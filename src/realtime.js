(() => {
    'use strict';

    class KickRealtimeClient {
        constructor(options = {}) {
            this.onEvent = options.onEvent || (() => {});
            this.onStatusChange = options.onStatusChange || (() => {});
            this.ws = null;
            this.provider = null;
            this.clientId = null;
            this.channelId = null;
            this.chatroomId = null;
            this.cmdId = 1;
            this.refreshTimer = null;
            this.reconnectTimer = null;
            this.reconnectAttempts = 0;
            this.manualClose = false;
            this.connectGeneration = 0;
        }

        nextId() {
            this.cmdId += 1;
            return this.cmdId;
        }

        setStatus(status, provider = null, error = null) {
            this.onStatusChange(status, provider, error);
        }

        generateClientId() {
            if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
                return crypto.randomUUID();
            }
            return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
                const r = (Math.random() * 16) | 0;
                const v = c === 'x' ? r : (r & 0x3) | 0x8;
                return v.toString(16);
            });
        }

        getChannelList(chatroomId, channelId) {
            const channels = [];
            if (chatroomId) {
                channels.push(`chatrooms.${chatroomId}.v2`);
                channels.push(`chatroom_${chatroomId}`);
                channels.push(`chatrooms.${chatroomId}`);
            }
            if (channelId) {
                channels.push(`channel_${channelId}`);
            }
            return channels;
        }

        async negotiate(channelId, clientId) {
            const headers = {
                'Content-Type': 'application/json',
                Accept: 'application/json'
            };
            const body = JSON.stringify({
                client: { id: clientId, type: 'web' },
                capabilities: {
                    accepted_providers: [{ provider: 'pusher' }, { provider: 'centrifugo' }]
                }
            });

            const urls = [];
            if (channelId) {
                urls.push(`https://web.kick.com/api/v1/realtime/channels/${channelId}/chat/connection`);
            }
            urls.push('https://web.kick.com/api/v1/realtime/connection');

            let lastErr = null;
            for (const url of urls) {
                try {
                    const res = await fetch(url, { method: 'POST', headers, body });
                    if (!res.ok) {
                        lastErr = new Error(`Realtime negotiate ${res.status}`);
                        continue;
                    }
                    const json = await res.json();
                    const connections = json?.data?.connections;
                    if (Array.isArray(connections) && connections.length > 0) {
                        return connections[0];
                    }
                    lastErr = new Error('No realtime connections returned');
                } catch (err) {
                    lastErr = err;
                }
            }
            throw lastErr || new Error('Failed to negotiate Kick realtime connection');
        }

        async fetchCentrifugoToken(clientId) {
            const res = await fetch('https://web.kick.com/api/v1/realtime/auth/connection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify({ client_id: clientId })
            });
            if (!res.ok) {
                throw new Error(`Centrifugo auth failed (${res.status})`);
            }
            const json = await res.json();
            const token = json?.data?.token;
            if (!token) {
                throw new Error('Centrifugo auth returned no token');
            }
            return token;
        }

        async connect(chatroomId, channelId) {
            if (!chatroomId && !channelId) return;

            const isSameTarget = this.chatroomId === chatroomId && this.channelId === channelId;
            if (isSameTarget && this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
                return;
            }

            this.disconnect();
            this.manualClose = false;
            this.chatroomId = chatroomId;
            this.channelId = channelId;
            this.clientId = this.generateClientId();
            this.cmdId = 1;
            const generation = ++this.connectGeneration;

            this.setStatus('connecting', null, null);

            try {
                const conn = await this.negotiate(channelId, this.clientId);
                if (this.manualClose || generation !== this.connectGeneration) return;

                const provider = conn.provider;
                this.provider = provider;

                if (provider === 'centrifugo' && conn.credentials?.url) {
                    const token = await this.fetchCentrifugoToken(this.clientId);
                    if (this.manualClose || generation !== this.connectGeneration) return;
                    this.openCentrifugo(conn.credentials.url, token, generation);
                } else if (provider === 'pusher' && (conn.credentials?.app_key || conn.credentials?.appKey)) {
                    const appKey = conn.credentials.app_key || conn.credentials.appKey;
                    const cluster = conn.credentials.cluster || 'us2';
                    this.openPusher(appKey, cluster, generation);
                } else {
                    throw new Error(`Unsupported realtime provider: ${provider}`);
                }
            } catch (err) {
                if (this.manualClose || generation !== this.connectGeneration) return;
                this.setStatus('error', this.provider, err.message || 'Connection failed');
                this.scheduleReconnect(generation);
            }
        }

        openCentrifugo(url, token, generation) {
            const ws = new WebSocket(url);
            this.ws = ws;

            ws.addEventListener('open', () => {
                if (this.manualClose || generation !== this.connectGeneration) {
                    ws.close();
                    return;
                }
                ws.send(JSON.stringify({ connect: { token, name: 'js' }, id: 1 }));
            });

            ws.addEventListener('message', (evt) => {
                if (generation !== this.connectGeneration) return;
                const raw = typeof evt.data === 'string' ? evt.data : '';
                const lines = raw.split('\n');
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;
                    let frame;
                    try {
                        frame = JSON.parse(trimmed);
                    } catch {
                        continue;
                    }

                    // Server ping frame `{}` expects `{}` pong
                    if (frame && typeof frame === 'object' && Object.keys(frame).length === 0) {
                        if (ws.readyState === WebSocket.OPEN) ws.send('{}');
                        continue;
                    }

                    if (frame.id === 1 && frame.connect) {
                        this.reconnectAttempts = 0;
                        this.setStatus('connected', 'centrifugo', null);

                        const channels = this.getChannelList(this.chatroomId, this.channelId);
                        for (const channel of channels) {
                            ws.send(JSON.stringify({ subscribe: { channel }, id: this.nextId() }));
                        }

                        const ttl = Number(frame.connect.ttl);
                        if (Number.isFinite(ttl) && ttl > 0) {
                            this.scheduleTokenRefresh(ttl, generation);
                        }
                        continue;
                    }

                    if (frame.error && frame.id === 1) {
                        this.setStatus('error', 'centrifugo', frame.error.message || 'Connect rejected');
                        continue;
                    }

                    if (frame.push?.pub?.data) {
                        this.handlePushPayload(frame.push.channel, frame.push.pub.data);
                    }
                }
            });

            ws.addEventListener('close', () => {
                if (this.ws === ws) this.ws = null;
                this.clearRefreshTimer();
                if (!this.manualClose && generation === this.connectGeneration) {
                    this.setStatus('reconnecting', 'centrifugo', null);
                    this.scheduleReconnect(generation);
                }
            });

            ws.addEventListener('error', () => {
                if (!this.manualClose && generation === this.connectGeneration) {
                    this.setStatus('error', 'centrifugo', 'WebSocket error');
                }
            });
        }

        openPusher(appKey, cluster, generation) {
            const url = `wss://ws-${cluster}.pusher.com/app/${appKey}?protocol=7&client=js&version=8.4.0&flash=false`;
            const ws = new WebSocket(url);
            this.ws = ws;

            ws.addEventListener('open', () => {
                if (this.manualClose || generation !== this.connectGeneration) {
                    ws.close();
                    return;
                }
                this.reconnectAttempts = 0;
                this.setStatus('connected', 'pusher', null);
                for (const channel of this.getChannelList(this.chatroomId, this.channelId)) {
                    ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel } }));
                }
            });

            ws.addEventListener('message', (evt) => {
                if (generation !== this.connectGeneration) return;
                let frame;
                try {
                    frame = JSON.parse(evt.data);
                } catch {
                    return;
                }
                if (frame.event === 'pusher:ping') {
                    if (ws.readyState === WebSocket.OPEN) {
                        ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
                    }
                    return;
                }
                if (frame.event === 'pusher:error') {
                    this.setStatus('error', 'pusher', frame.data?.message || 'Pusher error');
                    return;
                }
                if (frame.event && !frame.event.startsWith('pusher')) {
                    this.handlePushPayload(frame.channel || '', frame);
                }
            });

            ws.addEventListener('close', () => {
                if (this.ws === ws) this.ws = null;
                if (!this.manualClose && generation === this.connectGeneration) {
                    this.setStatus('reconnecting', 'pusher', null);
                    this.scheduleReconnect(generation);
                }
            });

            ws.addEventListener('error', () => {
                if (!this.manualClose && generation === this.connectGeneration) {
                    this.setStatus('error', 'pusher', 'WebSocket error');
                }
            });
        }

        handlePushPayload(channel, pubData) {
            let envelope = pubData;
            if (typeof envelope === 'string') {
                try {
                    envelope = JSON.parse(envelope);
                } catch {
                    return;
                }
            }
            if (!envelope || typeof envelope !== 'object') return;

            const eventName = envelope.event || envelope.type || 'unknown';
            let innerData = envelope.data;
            if (typeof innerData === 'string') {
                try {
                    innerData = JSON.parse(innerData);
                } catch {
                    innerData = { raw: innerData };
                }
            } else if (innerData === undefined) {
                innerData = envelope;
            }

            this.onEvent({
                channel,
                event: String(eventName),
                data: innerData,
                raw: envelope
            });
        }

        scheduleTokenRefresh(ttlSeconds, generation) {
            this.clearRefreshTimer();
            const delayMs = Math.max(ttlSeconds - 120, 60) * 1000;
            this.refreshTimer = setTimeout(async () => {
                if (this.manualClose || generation !== this.connectGeneration || !this.ws) return;
                try {
                    const freshToken = await this.fetchCentrifugoToken(this.clientId);
                    if (this.ws && this.ws.readyState === WebSocket.OPEN && generation === this.connectGeneration) {
                        this.ws.send(JSON.stringify({ refresh: { token: freshToken }, id: this.nextId() }));
                    }
                    this.scheduleTokenRefresh(ttlSeconds, generation);
                } catch (err) {
                    console.warn('KickLens: Token refresh failed', err);
                }
            }, delayMs);
        }

        scheduleReconnect(generation) {
            this.clearReconnectTimer();
            if (this.manualClose || generation !== this.connectGeneration) return;
            const delayMs = Math.min(2000 * Math.pow(2, this.reconnectAttempts), 30000);
            this.reconnectAttempts += 1;
            this.reconnectTimer = setTimeout(() => {
                if (!this.manualClose && generation === this.connectGeneration) {
                    this.connect(this.chatroomId, this.channelId);
                }
            }, delayMs);
        }

        clearRefreshTimer() {
            if (this.refreshTimer) {
                clearTimeout(this.refreshTimer);
                this.refreshTimer = null;
            }
        }

        clearReconnectTimer() {
            if (this.reconnectTimer) {
                clearTimeout(this.reconnectTimer);
                this.reconnectTimer = null;
            }
        }

        disconnect() {
            this.manualClose = true;
            this.connectGeneration += 1;
            this.clearRefreshTimer();
            this.clearReconnectTimer();
            this.reconnectAttempts = 0;
            if (this.ws) {
                try {
                    this.ws.close();
                } catch {
                    // ignore close errors
                }
                this.ws = null;
            }
            this.provider = null;
            this.setStatus('disconnected', null, null);
        }
    }

    if (typeof window !== 'undefined' && window.KickLens) {
        window.KickLens.KickRealtimeClient = KickRealtimeClient;
    }
    if (typeof globalThis !== 'undefined' && globalThis.KickLens) {
        globalThis.KickLens.KickRealtimeClient = KickRealtimeClient;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { KickRealtimeClient };
    }
})();

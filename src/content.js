(() => {
    'use strict';

    const KL = window.KickLens;
    const { state, ui, KickRealtimeClient } = KL;

    const EXCLUDED_ROUTES = new Set([
        'categories', 'following', 'dashboard', 'search', 'login', 'signup',
        'about', 'browse', 'events', 'transactions', 'settings', 'terms',
        'privacy', 'dmca', 'community-guidelines', 'cookies', 'clips', 'videos',
        'help', 'support', 'api', 'blog', 'careers', 'press', 'auth'
    ]);

    let ccvPollInterval = null;
    let tickInterval = null;
    let mutationTimer = null;
    let lastPathname = window.location.pathname;
    let channelFetchToken = 0;
    const recentActivityFingerprints = new Map();
    const ACTIVITY_DEDUP_WINDOW_MS = 5000;

    function isDuplicateActivity(fingerprint) {
        const now = Date.now();
        for (const [key, ts] of recentActivityFingerprints.entries()) {
            if (now - ts > ACTIVITY_DEDUP_WINDOW_MS) {
                recentActivityFingerprints.delete(key);
            }
        }
        const prev = recentActivityFingerprints.get(fingerprint);
        if (prev && now - prev <= ACTIVITY_DEDUP_WINDOW_MS) {
            return true;
        }
        recentActivityFingerprints.set(fingerprint, now);
        return false;
    }

    function getChannelSlugFromUrl() {
        const path = window.location.pathname.replace(/\/+$/, '');
        const match = path.match(/^\/([a-zA-Z0-9_-]+)$/);
        if (!match) return null;
        const slug = match[1];
        if (EXCLUDED_ROUTES.has(slug.toLowerCase())) return null;
        return slug;
    }

    function pushActivity(entry, dedupKey = null) {
        const fingerprint = dedupKey || `${entry.eventName || ''}|${entry.category || ''}|${entry.text || ''}|${entry.quotedContent || ''}`;
        if (isDuplicateActivity(fingerprint)) return;

        state.activity.unshift(entry);
        if (state.activity.length > 250) state.activity.pop();
        if (state.ui.modalOpen && state.ui.activeTab === 'activity') {
            ui.scheduleRender('activity', ui.renderActivityTab);
        }
        ui.pushChatNotification(entry);
    }

    function parseActivityEvent(eventName, data = {}) {
        const now = Date.now();
        const time = KL.formatShortTime(now);
        const isoTime = new Date(now).toISOString();
        const explicitId = data.id || data.redemption?.id || null;
        const makeDedup = (fallback) => `${eventName}|${explicitId || fallback}`;

        if (eventName.includes('UserBannedEvent')) {
            const user = data.user?.username || 'A user';
            const mod = data.banned_by?.username || 'Moderator';
            const text = data.permanent
                ? `${user} was permanently banned by ${mod}`
                : `${user} was timed out${data.duration ? ` for ${data.duration}m` : ''} by ${mod}`;
            pushActivity({ time, isoTime, category: 'moderation', eventName, actor: mod, targetUser: user, text, color: '#f87171' }, makeDedup(`${user}|${data.permanent}|${data.duration || ''}`));
        } else if (eventName.includes('UserUnbannedEvent')) {
            const user = data.user?.username || 'A user';
            const mod = data.unbanned_by?.username || 'Moderator';
            pushActivity({ time, isoTime, category: 'moderation', eventName, actor: mod, targetUser: user, text: `${user} was unbanned by ${mod}`, color: '#53fc18' }, makeDedup(user));
        } else if (eventName.includes('MessageDeletedEvent')) {
            const isAi = Boolean(data.aiModerated);
            const actor = data.deleted_by?.username || data.moderator?.username || data.actor?.username || (isAi ? 'AutoMod (AI)' : 'Moderator');
            const msgId = data.message?.id;
            const cached = msgId ? state.analytics.recentMessages.get(msgId) : null;
            const username = data.message?.sender?.username || cached?.sender || null;
            const reasons = Array.isArray(data.violatedRules)
                ? data.violatedRules.map((r) => String(r).replace(/_/g, ' '))
                : [];
            const text = `Message${username ? ` from ${username}` : ''} deleted by ${actor}`;
            const quotedContent = cached?.content ?? data.message?.content ?? undefined;
            const unavailableNote = quotedContent === undefined ? 'Message content unavailable (sent before you joined)' : null;
            pushActivity(
                { time, isoTime, category: 'moderation', eventName, actor, targetUser: username, isAi, text, color: '#fbbf24', reasons, quotedContent, unavailableNote },
                `${eventName}|${msgId || explicitId || text}`
            );
        } else if (eventName.includes('ChatroomClearEvent')) {
            pushActivity({ time, isoTime, category: 'moderation', eventName, actor: 'Moderator', text: 'Chatroom was cleared by a moderator', color: '#f87171' }, makeDedup('clear'));
        } else if (eventName.includes('SubscriptionEvent') && !eventName.includes('Gifted')) {
            const user = data.username || 'Someone';
            const months = data.months ? ` (Month ${data.months})` : '';
            pushActivity({ time, isoTime, category: 'subs', eventName, targetUser: user, text: `${user} subscribed!${months}`, color: '#53fc18' }, makeDedup(`${user}|${data.months || ''}`));
        } else if (eventName.includes('LuckyUsersWhoGotGiftSubscriptionsEvent') || eventName.includes('GiftedSubscriptionsEvent')) {
            const gifter = data.gifter_username || 'Someone';
            const amount = data.usernames?.length || data.gifted_usernames?.length || 'some';
            pushActivity({ time, isoTime, category: 'subs', eventName, targetUser: gifter, text: `${gifter} gifted ${amount} subs!`, color: '#53fc18' }, makeDedup(`${gifter}|${amount}`));
        } else if (eventName.includes('KicksGifted')) {
            const sender = data.sender?.username || data.username || 'Someone';
            const amt = data.gift?.amount || data.amount || '';
            pushActivity({ time, isoTime, category: 'subs', eventName, targetUser: sender, text: `${sender} gifted ${amt ? `${amt} ` : ''}Kicks!`, color: '#53fc18' }, makeDedup(`${sender}|${amt}`));
        } else if (eventName.includes('StreamHostedEvent')) {
            const host = data.host_username || data.username || 'Someone';
            const viewers = data.number_viewers ? ` with ${KL.formatNum(data.number_viewers)} viewers` : '';
            pushActivity({ time, isoTime, category: 'channel', eventName, targetUser: host, text: `Hosted by ${host}${viewers}`, color: '#38bdf8' }, makeDedup(`${host}|${data.number_viewers || ''}`));
        } else if (eventName.includes('RewardRedeemedEvent')) {
            const user = data.username || data.user?.username || 'Someone';
            const reward = data.reward_title || data.title || 'a reward';
            pushActivity({ time, isoTime, category: 'channel', eventName, targetUser: user, text: `${user} redeemed ${reward}`, color: '#a78bfa' }, makeDedup(`${user}|${reward}`));
        } else if (eventName.includes('ChatroomUpdatedEvent') || eventName.includes('SlowMode') || eventName.includes('FollowersMode')) {
            pushActivity({ time, isoTime, category: 'channel', eventName, text: 'Chatroom settings were updated', color: '#38bdf8' }, makeDedup('settings'));
        } else if (eventName.includes('StreamTitleUpdatedEvent') || eventName.includes('StreamTitleEvent')) {
            pushActivity({ time, isoTime, category: 'channel', eventName, text: 'Stream title was updated', color: '#38bdf8' }, makeDedup(data.title || 'title'));
        } else if (eventName.includes('FollowersUpdatedEvent') || eventName.includes('NewFollowerEvent')) {
            const user = data.username || data.follower?.username;
            if (user) {
                pushActivity({ time, isoTime, category: 'channel', eventName, targetUser: user, text: `${user} just followed!`, color: '#38bdf8' }, makeDedup(user));
            }
        }
    }

    function handleRealtimeEvent({ channel, event, data, raw }) {
        const now = Date.now();
        if (!state.rawPaused) {
            state.analytics.rawEvents.unshift({
                timestamp: KL.formatTimeWithSeconds(now),
                channel,
                event,
                payload: raw
            });
            if (state.analytics.rawEvents.length > 500) state.analytics.rawEvents.pop();
            if (state.ui.modalOpen && state.ui.activeTab === 'raw') {
                ui.scheduleRender('raw', ui.renderRawTab);
            }
        }

        if (event.includes('ChatMessageEvent')) {
            const inner = data || {};
            const msgId = inner.id;
            if (msgId && state.processedMsgIds.has(msgId)) return;
            if (msgId) {
                state.processedMsgIds.add(msgId);
                if (state.processedMsgIds.size > 2500) {
                    const first = state.processedMsgIds.values().next().value;
                    state.processedMsgIds.delete(first);
                }
            }

            const username = inner.sender?.username || 'unknown';
            const lowerUsername = username.toLowerCase();
            const content = String(inner.content || '');
            const isBot = state.excludedBotsSet.has(lowerUsername);
            const badges = Array.isArray(inner.sender?.identity?.badges) ? inner.sender.identity.badges : [];
            const isMod = badges.some((b) => b.type === 'moderator' || b.type === 'broadcaster');
            const isSub = badges.some((b) => b.type === 'subscriber');

            const textWithoutEmotes = content.replace(/\[emote:\d+:[^\]]+\]/g, '');
            const plainText = textWithoutEmotes.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]/gu, '');
            const isEmoji = content.trim().length > 0 && plainText.length === 0;

            state.analytics.chatLog.unshift({
                id: msgId || `${now}-${Math.random().toString(36).slice(2, 7)}`,
                timestamp: KL.formatTimeWithSeconds(now),
                isoTime: new Date(now).toISOString(),
                username,
                lowerUsername,
                content,
                isBot,
                isMod,
                isSub,
                isEmoji,
                color: KL.sanitizeColor(inner.sender?.identity?.color)
            });
            if (state.analytics.chatLog.length > 1000) state.analytics.chatLog.pop();

            if (state.ui.modalOpen && state.ui.activeTab === 'chat') {
                ui.scheduleRender('chat', ui.renderChatTab);
            }

            if (isBot) return;

            if (msgId) {
                state.analytics.recentMessages.set(msgId, { content, sender: username });
                if (state.analytics.recentMessages.size > 1000) {
                    const firstKey = state.analytics.recentMessages.keys().next().value;
                    state.analytics.recentMessages.delete(firstKey);
                }
            }

            const words = KL.countWords(content);
            const weight = KL.getMessageWeight(content);
            state.analytics.messageCount += 1;
            state.analytics.totalWordsCount += words;
            state.analytics.uniqueUsernames.add(lowerUsername);
            state.analytics.topUsernames.set(username, (state.analytics.topUsernames.get(username) || 0) + 1);
            state.analytics.messageHistory.push({ ts: now, user: lowerUsername, weight });

            ui.updateBadgeReadout();
            return;
        }

        parseActivityEvent(event, data || {});
    }

    const realtimeClient = new KickRealtimeClient({
        onEvent: handleRealtimeEvent,
        onStatusChange: (status, provider, error) => {
            state.realtimeStatus = status;
            state.realtimeProvider = provider;
            state.realtimeError = error;
            ui.updateBadgeReadout();
            ui.updateHeaderStatus();
        }
    });

    async function fetchChannelJson(slug) {
        for (const url of [
            `https://kick.com/api/v1/channels/${encodeURIComponent(slug)}`,
            `https://kick.com/api/v2/channels/${encodeURIComponent(slug)}`
        ]) {
            try {
                const res = await fetch(url, { headers: { Accept: 'application/json' } });
                if (res.ok) return await res.json();
            } catch {
                // try fallback
            }
        }
        return null;
    }

    async function fetchChatSettings(channelId) {
        if (!channelId) return null;
        try {
            const res = await fetch(`https://web.kick.com/api/v1/channels/${channelId}/chat/settings`, {
                headers: { Accept: 'application/json' }
            });
            if (!res.ok) return null;
            const json = await res.json();
            return json?.data || null;
        } catch {
            return null;
        }
    }

    function stopTimers() {
        if (ccvPollInterval) {
            clearInterval(ccvPollInterval);
            ccvPollInterval = null;
        }
        if (tickInterval) {
            clearInterval(tickInterval);
            tickInterval = null;
        }
    }

    function startTimers(slug, chatroomId, channelId) {
        stopTimers();

        tickInterval = setInterval(() => {
            const now = Date.now();
            state.analytics.messageHistory = state.analytics.messageHistory.filter((m) => now - m.ts < 180000);
            KL.recordEngagementSample(false);
            ui.updateBadgeReadout();
            if (state.ui.modalOpen && state.ui.activeTab === 'analytics') {
                ui.scheduleRender('analytics', ui.renderAnalyticsTab);
            }
        }, 1000);

        ccvPollInterval = setInterval(async () => {
            if (state.currentChannel !== slug) return;
            const fresh = await fetchChannelJson(slug);
            if (!fresh || state.currentChannel !== slug) return;
            state.channelData = { ...state.channelData, ...fresh };
            const ccv = fresh.livestream?.viewer_count || 0;
            KL.recordCcvSample(ccv);
            ui.mountOrUpdateBadge();
            if (state.ui.modalOpen) {
                if (state.ui.activeTab === 'analytics') ui.scheduleRender('analytics', ui.renderAnalyticsTab);
                else if (state.ui.activeTab === 'profile') ui.scheduleRender('profile', ui.renderProfileTab);
            }
            const nextChatroomId = fresh.chatroom?.id || chatroomId;
            const nextChannelId = fresh.id || channelId;
            if (nextChatroomId && state.realtimeStatus === 'disconnected') {
                realtimeClient.connect(nextChatroomId, nextChannelId);
            }
        }, 15000);
    }

    async function loadChannel(slug) {
        const token = ++channelFetchToken;
        state.isFetchingChannel = true;
        try {
            const data = await fetchChannelJson(slug);
            if (token !== channelFetchToken || state.currentChannel !== slug) return;
            if (!data) return;

            state.channelData = data;
            const initialCcv = data.livestream?.viewer_count || 0;
            state.analytics = KL.createEmptyAnalytics(data.chatroom?.id || null, initialCcv);
            KL.recordEngagementSample(true);

            ui.mountOrUpdateBadge();
            ui.updateHeaderStatus();
            if (state.ui.modalOpen) {
                ui.renderProfileTab();
                ui.renderAnalyticsTab();
            }

            if (data.chatroom?.id || data.id) {
                realtimeClient.connect(data.chatroom?.id, data.id);
            }
            startTimers(slug, data.chatroom?.id, data.id);

            const settings = await fetchChatSettings(data.id);
            if (token === channelFetchToken && settings) {
                state.chatSettings = settings;
                if (state.ui.modalOpen && state.ui.activeTab === 'profile') {
                    ui.renderProfileTab();
                }
            }
        } finally {
            if (token === channelFetchToken) {
                state.isFetchingChannel = false;
            }
        }
    }

    function reconcileRoute() {
        const slug = getChannelSlugFromUrl();
        if (!slug) {
            if (state.currentChannel !== null) {
                channelFetchToken += 1;
                stopTimers();
                realtimeClient.disconnect();
                recentActivityFingerprints.clear();
                KL.resetChannelState(null);
                ui.removeBadge();
                ui.clearChatNotifications();
                ui.closeModal();
            }
            return;
        }

        if (slug !== state.currentChannel) {
            channelFetchToken += 1;
            stopTimers();
            realtimeClient.disconnect();
            recentActivityFingerprints.clear();
            KL.resetChannelState(slug);
            ui.clearChatNotifications();
            ui.mountOrUpdateBadge();
            loadChannel(slug);
            return;
        }

        ui.mountOrUpdateBadge();
        ui.updateChatNotifsPosition();
    }

    function scheduleReconcile() {
        if (mutationTimer) clearTimeout(mutationTimer);
        mutationTimer = setTimeout(() => {
            mutationTimer = null;
            reconcileRoute();
        }, 150);
    }

    // Listen for toolbar popup messages
    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
            if (msg?.type === 'KICKLENS_GET_STATUS') {
                sendResponse({
                    channel: state.currentChannel,
                    isLive: Boolean(state.channelData?.livestream),
                    ccv: state.analytics.currentCCV,
                    engagement: Number(KL.calculateEngagementRate(state.analytics).toFixed(1)),
                    messageCount: state.analytics.messageCount,
                    realtimeStatus: state.realtimeStatus,
                    realtimeProvider: state.realtimeProvider
                });
                return false;
            }
            if (msg?.type === 'KICKLENS_OPEN_MODAL') {
                if (state.currentChannel) {
                    ui.openModal(msg.tab || null);
                    sendResponse({ ok: true });
                } else {
                    sendResponse({ ok: false, error: 'Not on a Kick channel page' });
                }
                return false;
            }
            return false;
        });
    }

    // React to storage updates (excludedBots / showInlineBadge / chat notifications)
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
        chrome.storage.onChanged.addListener(async (changes, areaName) => {
            if (areaName !== 'local') return;
            if (changes.excludedBots || changes.showInlineBadge || changes.showChatNotifications || changes.chatNotificationScope) {
                await KL.loadSettings();
                ui.mountOrUpdateBadge();
                if (!state.settings.showChatNotifications) {
                    ui.clearChatNotifications();
                }
            }
        });
    }

    // Watch DOM mutations (debounced), resizes, and SPA navigations
    const observer = new MutationObserver(scheduleReconcile);
    observer.observe(document.body, { subtree: true, childList: true });
    window.addEventListener('resize', scheduleReconcile, { passive: true });
    window.addEventListener('popstate', reconcileRoute);
    setInterval(() => {
        if (window.location.pathname !== lastPathname) {
            lastPathname = window.location.pathname;
            reconcileRoute();
        }
    }, 600);

    (async () => {
        await KL.loadSettings();
        reconcileRoute();
    })();
})();

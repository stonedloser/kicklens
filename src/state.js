(() => {
    'use strict';

    const BUILT_IN_BOTS = ['kicklet', 'kickbot'];

    const DEFAULT_SETTINGS = {
        excludedBots: [],
        showInlineBadge: true,
        showChatNotifications: true,
        chatNotificationScope: 'all'
    };

    const icons = {
        activity: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
        lens: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><polyline points="7.5 11 9.5 11 10.5 8.5 12 13.5 13 11 14.5 11"></polyline></svg>`,
        close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
        check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#53fc18" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
        x: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
        info: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
        help: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
        download: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
        copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`,
        pause: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`,
        play: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`,
        trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`,
        verified: `<svg width="15" height="15" viewBox="0 0 24 24" fill="#53fc18" aria-hidden="true"><path d="M12 2l2.39 2.26 3.24-.52 1.07 3.1 2.86 1.62-.63 3.22.63 3.22-2.86 1.62-1.07 3.1-3.24-.52L12 22l-2.39-2.26-3.24.52-1.07-3.1-2.86-1.62.63-3.22-.63-3.22 2.86-1.62 1.07-3.1 3.24.52L12 2zm-1.15 13.7l5.3-5.3-1.4-1.4-3.9 3.88-1.8-1.8-1.4 1.42 3.2 3.2z"></path></svg>`,
        external: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
        search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
        users: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
        shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
        message: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`,
        code: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>`
    };

    function createEmptyAnalytics(chatroomId = null, initialCCV = 0) {
        const now = Date.now();
        return {
            chatroomId,
            startTime: now,
            messageCount: 0,
            totalWordsCount: 0,
            uniqueUsernames: new Set(),
            topUsernames: new Map(),
            totalViewerCount: initialCCV > 0 ? initialCCV : 0,
            peakViewerCount: initialCCV > 0 ? initialCCV : 0,
            updateCount: initialCCV > 0 ? 1 : 0,
            currentCCV: initialCCV > 0 ? initialCCV : 0,
            messageHistory: [],
            lastTrendRecordTime: now,
            lastEngagementSparkTime: 0,
            engagementTrend: [],
            ccvHistory: initialCCV > 0 ? [{ ts: now, time: formatShortTime(now), value: initialCCV }] : [],
            engagementHistory: [],
            recentMessages: new Map(),
            rawEvents: [],
            chatLog: []
        };
    }

    function escapeHtml(unsafe) {
        if (unsafe === null || unsafe === undefined) return '';
        return String(unsafe)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function sanitizeColor(color) {
        if (typeof color !== 'string') return '#e0e4eb';
        const trimmed = color.trim();
        return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : '#e0e4eb';
    }

    function formatShortTime(ts) {
        return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function formatTimeWithSeconds(ts) {
        return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    function formatDuration(ms) {
        if (!Number.isFinite(ms) || ms < 0) return '0m 0s';
        const totalSeconds = Math.floor(ms / 1000);
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        return `${h > 0 ? `${h}h ` : ''}${m}m ${s}s`;
    }

    function formatNum(n) {
        const num = Number(n);
        if (!Number.isFinite(num)) return '0';
        return Math.round(num).toLocaleString();
    }

    function formatCompactNum(n) {
        const num = Number(n);
        if (!Number.isFinite(num)) return '0';
        if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
        if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
        return String(Math.round(num));
    }

    function formatDate(dateStr) {
        if (!dateStr) return 'N/A';
        const parsed = new Date(dateStr);
        if (Number.isNaN(parsed.getTime())) return 'N/A';
        return parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    }

    function formatSecondsDuration(seconds) {
        const sec = Number(seconds);
        if (!Number.isFinite(sec) || sec <= 0) return '0s';
        if (sec >= 86400) {
            const days = Math.round(sec / 86400);
            return `${days}d`;
        }
        if (sec >= 3600) {
            const hours = Math.round(sec / 3600);
            return `${hours}h`;
        }
        if (sec >= 60) {
            const mins = Math.round(sec / 60);
            return `${mins}m`;
        }
        return `${Math.round(sec)}s`;
    }

    function countWords(message) {
        if (typeof message !== 'string') return 0;
        return message.trim().split(/\s+/).filter((w) => w.length > 0).length;
    }

    function getMessageWeight(text) {
        if (!text || typeof text !== 'string') return 0.2;
        const withoutEmotes = text.replace(/\[emote:\d+:[^\]]+\]/g, ' ');
        const cleanText = withoutEmotes.replace(/[^\p{L}\p{N}\s]/gu, '');
        const wordCount = cleanText.trim().split(/\s+/).filter((w) => w.length > 1).length;
        if (wordCount === 0) return 0.2;
        if (wordCount <= 3) return 1.0;
        if (wordCount <= 7) return 2.0;
        return 3.0;
    }

    function calculateEngagementRate(analytics = state.analytics) {
        if (!analytics || analytics.currentCCV <= 0) return 0.0;
        const userMaxWeights = new Map();
        for (const msg of analytics.messageHistory) {
            const currentMax = userMaxWeights.get(msg.user) || 0;
            if (msg.weight > currentMax) {
                userMaxWeights.set(msg.user, msg.weight);
            }
        }
        let totalScore = 0;
        for (const weight of userMaxWeights.values()) {
            totalScore += weight;
        }
        return (totalScore / analytics.currentCCV) * 100;
    }

    function getEngagementColor(pct) {
        if (pct > 20.0) return '#53fc18';
        if (pct > 10.0) return '#f87171';
        if (pct > 3.0) return '#fbbf24';
        return '#38bdf8';
    }

    function getFollowersCount(channelData) {
        if (!channelData) return 0;
        const raw = channelData.followersCount ?? channelData.followers_count ?? 0;
        const parsed = Number(raw);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function csvCell(value) {
        const str = value === null || value === undefined ? '' : String(value);
        const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
        return `"${neutralized.replace(/"/g, '""')}"`;
    }

    function downloadFile(filename, content, mimeType) {
        try {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                link.remove();
                URL.revokeObjectURL(url);
            }, 250);
            return true;
        } catch (err) {
            console.error('KickLens: Export failed', err);
            return false;
        }
    }

    function buildExportSlug() {
        const slug = (state.currentChannel || 'kick').replace(/[^a-zA-Z0-9_-]/g, '');
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        return `kicklens-${slug}-${stamp}`;
    }

    function exportAnalytics(format = 'json') {
        const a = state.analytics;
        const now = Date.now();
        const elapsedMs = Math.max(now - a.startTime, 1000);
        const elapsedMin = Math.max(elapsedMs / 60000, 0.01);
        const avgCCV = a.updateCount > 0 ? Math.round(a.totalViewerCount / a.updateCount) : 0;
        const engPct = Number(calculateEngagementRate(a).toFixed(2));
        const sessionEngPct = avgCCV > 0 ? Number(((a.uniqueUsernames.size / avgCCV) * 100).toFixed(2)) : 0;
        const topChatters = Array.from(a.topUsernames.entries())
            .sort((x, y) => y[1] - x[1])
            .slice(0, 20)
            .map(([username, messages]) => ({ username, messages }));

        const summary = {
            channel: state.currentChannel,
            exportedAt: new Date(now).toISOString(),
            sessionDurationMs: elapsedMs,
            sessionDuration: formatDuration(elapsedMs),
            currentCCV: a.currentCCV,
            peakCCV: a.peakViewerCount,
            averageCCV: avgCCV,
            totalMessages: a.messageCount,
            uniqueChatters: a.uniqueUsernames.size,
            wordsPerMinute: Number((a.totalWordsCount / elapsedMin).toFixed(1)),
            messagesPerMinute: Number((a.messageCount / elapsedMin).toFixed(1)),
            sessionEngagementPct: sessionEngPct,
            threeMinEngagementPct: engPct,
            ccvHistory: a.ccvHistory,
            engagementHistory: a.engagementHistory,
            engagementTrend: a.engagementTrend,
            topChatters
        };

        if (format === 'csv') {
            const rows = [
                ['metric', 'value'],
                ['channel', summary.channel],
                ['exported_at', summary.exportedAt],
                ['session_duration', summary.sessionDuration],
                ['current_ccv', summary.currentCCV],
                ['peak_ccv', summary.peakCCV],
                ['average_ccv', summary.averageCCV],
                ['total_messages', summary.totalMessages],
                ['unique_chatters', summary.uniqueChatters],
                ['words_per_min', summary.wordsPerMinute],
                ['messages_per_min', summary.messagesPerMinute],
                ['session_engagement_pct', summary.sessionEngagementPct],
                ['three_min_engagement_pct', summary.threeMinEngagementPct]
            ];
            for (const c of topChatters) {
                rows.push([`top_chatter_${c.username}`, c.messages]);
            }
            const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
            return downloadFile(`${buildExportSlug()}-analytics.csv`, csv, 'text/csv;charset=utf-8');
        }

        return downloadFile(`${buildExportSlug()}-analytics.json`, JSON.stringify(summary, null, 2), 'application/json');
    }

    function exportActivity(format = 'json', items = state.activity) {
        if (format === 'csv') {
            const rows = [['timestamp', 'category', 'event', 'text', 'deleted_content']];
            for (const item of items) {
                rows.push([item.isoTime || item.time, item.category, item.eventName || '', item.text, item.quotedContent || '']);
            }
            const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
            return downloadFile(`${buildExportSlug()}-activity.csv`, csv, 'text/csv;charset=utf-8');
        }
        const payload = items.map(({ isoTime, time, category, eventName, text, quotedContent, reasons }) => ({
            timestamp: isoTime || time,
            category,
            event: eventName || '',
            text,
            deletedContent: quotedContent || null,
            reasons: reasons || []
        }));
        return downloadFile(`${buildExportSlug()}-activity.json`, JSON.stringify(payload, null, 2), 'application/json');
    }

    function exportChatLog(format = 'json', items = state.analytics.chatLog) {
        if (format === 'csv') {
            const rows = [['timestamp', 'username', 'is_mod', 'is_sub', 'is_bot', 'is_emoji_only', 'content']];
            for (const msg of items) {
                rows.push([msg.isoTime || msg.timestamp, msg.username, msg.isMod, msg.isSub, msg.isBot, msg.isEmoji, msg.content]);
            }
            const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
            return downloadFile(`${buildExportSlug()}-chat.csv`, csv, 'text/csv;charset=utf-8');
        }
        const payload = items.map((m) => ({
            id: m.id,
            timestamp: m.isoTime || m.timestamp,
            username: m.username,
            isMod: m.isMod,
            isSub: m.isSub,
            isBot: m.isBot,
            isEmojiOnly: m.isEmoji,
            color: m.color,
            content: m.content
        }));
        return downloadFile(`${buildExportSlug()}-chat.json`, JSON.stringify(payload, null, 2), 'application/json');
    }

    function exportRawJson(items = state.analytics.rawEvents) {
        return downloadFile(`${buildExportSlug()}-raw-events.json`, JSON.stringify(items, null, 2), 'application/json');
    }

    const state = {
        currentChannel: null,
        channelData: null,
        chatSettings: null,
        isFetchingChannel: false,
        activity: [],
        processedMsgIds: new Set(),
        analytics: createEmptyAnalytics(),
        realtimeStatus: 'disconnected',
        realtimeProvider: null,
        realtimeError: null,
        rawPaused: false,
        settings: { ...DEFAULT_SETTINGS },
        excludedBotsSet: new Set(BUILT_IN_BOTS),
        ui: {
            activeTab: 'analytics',
            chatFilters: { text: '', bots: false, mods: false, subs: false, emoji: false },
            activityFilter: 'all',
            rawFilter: '',
            modalOpen: false
        }
    };

    function applySettings(raw = {}) {
        const customBots = Array.isArray(raw.excludedBots)
            ? raw.excludedBots.map((b) => String(b).trim().toLowerCase()).filter(Boolean)
            : [];
        const showInlineBadge = typeof raw.showInlineBadge === 'boolean' ? raw.showInlineBadge : true;
        const showChatNotifications = typeof raw.showChatNotifications === 'boolean' ? raw.showChatNotifications : true;
        const chatNotificationScope = raw.chatNotificationScope === 'moderation' ? 'moderation' : 'all';

        state.settings = {
            excludedBots: Array.from(new Set(customBots)),
            showInlineBadge,
            showChatNotifications,
            chatNotificationScope
        };
        state.excludedBotsSet = new Set([...BUILT_IN_BOTS, ...state.settings.excludedBots]);
    }

    async function loadSettings() {
        if (typeof chrome === 'undefined' || !chrome.storage?.local) return state.settings;
        try {
            const stored = await chrome.storage.local.get([
                'excludedBots',
                'showInlineBadge',
                'showChatNotifications',
                'chatNotificationScope'
            ]);
            applySettings(stored);
        } catch (err) {
            console.error('KickLens: Failed to load settings', err);
        }
        return state.settings;
    }

    function resetChannelState(channelSlug) {
        state.currentChannel = channelSlug;
        state.channelData = null;
        state.chatSettings = null;
        state.activity = [];
        state.processedMsgIds.clear();
        state.analytics = createEmptyAnalytics(null, 0);
        state.realtimeStatus = 'disconnected';
        state.realtimeProvider = null;
        state.realtimeError = null;
    }

    function recordCcvSample(ccv) {
        const value = Number(ccv) || 0;
        const now = Date.now();
        state.analytics.currentCCV = value;
        if (value > 0) {
            state.analytics.totalViewerCount += value;
            state.analytics.updateCount += 1;
            if (value > state.analytics.peakViewerCount) {
                state.analytics.peakViewerCount = value;
            }
        }
        state.analytics.ccvHistory.push({ ts: now, time: formatShortTime(now), value });
        if (state.analytics.ccvHistory.length > 120) {
            state.analytics.ccvHistory.shift();
        }
    }

    function recordEngagementSample(force = false) {
        const now = Date.now();
        const pct = Number(calculateEngagementRate(state.analytics).toFixed(1));
        if (force || now - state.analytics.lastEngagementSparkTime >= 30000) {
            state.analytics.engagementHistory.push({ ts: now, time: formatShortTime(now), value: pct });
            if (state.analytics.engagementHistory.length > 120) {
                state.analytics.engagementHistory.shift();
            }
            state.analytics.lastEngagementSparkTime = now;
        }
        if (now - state.analytics.lastTrendRecordTime >= 180000) {
            state.analytics.engagementTrend.push({ time: formatShortTime(now), pct: pct.toFixed(1) });
            if (state.analytics.engagementTrend.length > 8) {
                state.analytics.engagementTrend.shift();
            }
            state.analytics.lastTrendRecordTime = now;
        }
    }

    const api = {
        BUILT_IN_BOTS,
        DEFAULT_SETTINGS,
        icons,
        state,
        createEmptyAnalytics,
        escapeHtml,
        sanitizeColor,
        formatShortTime,
        formatTimeWithSeconds,
        formatDuration,
        formatNum,
        formatCompactNum,
        formatDate,
        formatSecondsDuration,
        countWords,
        getMessageWeight,
        calculateEngagementRate,
        getEngagementColor,
        getFollowersCount,
        csvCell,
        downloadFile,
        exportAnalytics,
        exportActivity,
        exportChatLog,
        exportRawJson,
        applySettings,
        loadSettings,
        resetChannelState,
        recordCcvSample,
        recordEngagementSample
    };

    if (typeof window !== 'undefined') {
        window.KickLens = api;
    }
    if (typeof globalThis !== 'undefined') {
        globalThis.KickLens = api;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})();

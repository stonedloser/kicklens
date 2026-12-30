(() => {
    'use strict';

    const KL = window.KickLens;
    const { icons, state, charts, styles } = KL;

    let badgeHost = null;
    let badgeShadow = null;
    let modalHost = null;
    let modalShadow = null;
    let dialogEl = null;
    let chatNotifsHost = null;
    let chatNotifsShadow = null;
    let activeNotifs = [];
    let toastTimer = null;
    let pendingFrames = new Set();

    function scheduleRender(key, fn) {
        if (pendingFrames.has(key)) return;
        pendingFrames.add(key);
        requestAnimationFrame(() => {
            pendingFrames.delete(key);
            fn();
        });
    }

    function isVisibleElement(el) {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
    }

    function findDesktopActionRow() {
        const candidates = document.querySelectorAll('button[data-testid="follow-button"], button[data-testid="sub-button"]');
        for (const btn of candidates) {
            if (!isVisibleElement(btn)) continue;
            // Walk up past `display: contents` wrappers to the horizontal flex button row
            let node = btn.parentElement;
            while (node && node !== document.body) {
                const cs = window.getComputedStyle(node);
                if (cs.display.includes('flex') && cs.flexDirection.startsWith('row')) {
                    return node;
                }
                node = node.parentElement;
            }
            return btn.parentElement;
        }
        return null;
    }

    function findMobileWatchFoldRow() {
        const moreBtns = document.querySelectorAll('button[aria-label="Show more"]');
        for (const btn of moreBtns) {
            if (!isVisibleElement(btn)) continue;
            if (btn.parentElement && isVisibleElement(btn.parentElement)) {
                return btn.parentElement;
            }
        }
        return null;
    }

    function ensureBadgeShadow() {
        if (!badgeHost || !badgeHost.isConnected) {
            badgeHost = document.createElement('div');
            badgeHost.id = 'kicklens-badge-host';
            badgeShadow = badgeHost.attachShadow({ mode: 'open' });
            badgeShadow.innerHTML = `
                <style>${styles.BADGE_CSS}</style>
                <button type="button" class="kl-badge-btn" id="kl-badge-btn" title="Open KickLens Stream Analyzer" aria-label="Open KickLens Stream Analyzer">
                    <span class="kl-status-dot" id="kl-badge-dot"></span>
                    <span class="kl-badge-icon">${icons.activity}</span>
                    <span class="kl-badge-val" id="kl-badge-val">0.0%</span>
                </button>
            `;
            badgeShadow.getElementById('kl-badge-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                openModal();
            });
        }
        return badgeHost;
    }

    function removeBadge() {
        if (badgeHost && badgeHost.parentElement) {
            badgeHost.remove();
        }
    }

    function mountOrUpdateBadge() {
        if (!state.currentChannel || !state.settings.showInlineBadge) {
            removeBadge();
            return;
        }

        const host = ensureBadgeShadow();
        const desktopRow = findDesktopActionRow();

        if (desktopRow) {
            host.setAttribute('data-kl-anchor', 'desktop');
            if (host.parentElement !== desktopRow) {
                desktopRow.insertBefore(host, desktopRow.firstChild);
            }
        } else {
            const mobileRow = findMobileWatchFoldRow();
            if (mobileRow) {
                host.setAttribute('data-kl-anchor', 'mobile');
                if (host.parentElement !== mobileRow) {
                    mobileRow.insertBefore(host, mobileRow.firstChild);
                }
            } else {
                host.setAttribute('data-kl-anchor', 'floating');
                if (host.parentElement !== document.body) {
                    document.body.appendChild(host);
                }
            }
        }

        updateBadgeReadout();
    }

    function updateBadgeReadout() {
        if (!badgeShadow) return;
        const valEl = badgeShadow.getElementById('kl-badge-val');
        const dotEl = badgeShadow.getElementById('kl-badge-dot');
        const btnEl = badgeShadow.getElementById('kl-badge-btn');
        if (valEl) {
            const eng = KL.calculateEngagementRate(state.analytics);
            valEl.textContent = `${eng.toFixed(1)}%`;
        }
        if (dotEl) {
            dotEl.className = `kl-status-dot ${state.realtimeStatus}`;
        }
        if (btnEl) {
            const statusLabel = state.realtimeStatus === 'connected'
                ? `Live (${state.realtimeProvider || 'ws'})`
                : state.realtimeStatus;
            btnEl.title = `KickLens: ${state.currentChannel || ''} — ${statusLabel}`;
        }
    }

    function showToast(message) {
        if (!modalShadow) return;
        const toast = modalShadow.getElementById('kl-toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2000);
    }

    function getStatusLabel() {
        switch (state.realtimeStatus) {
            case 'connected':
                return state.realtimeProvider === 'centrifugo' ? 'Live · Centrifugo' : `Live · ${state.realtimeProvider || 'WS'}`;
            case 'connecting':
                return 'Connecting...';
            case 'reconnecting':
                return 'Reconnecting...';
            case 'error':
                return state.realtimeError ? `Error: ${state.realtimeError}` : 'Connection error';
            default:
                return 'Offline / Idle';
        }
    }

    function updateHeaderStatus() {
        if (!modalShadow) return;
        const slugEl = modalShadow.getElementById('kl-title-slug');
        const dotEl = modalShadow.getElementById('kl-conn-dot');
        const labelEl = modalShadow.getElementById('kl-conn-label');
        const slug = state.channelData?.slug || state.currentChannel || 'channel';
        if (slugEl) slugEl.textContent = `@${slug}`;
        if (dotEl) dotEl.className = `kl-conn-dot ${state.realtimeStatus}`;
        if (labelEl) labelEl.textContent = getStatusLabel();
    }

    function ensureModal() {
        if (modalHost && modalHost.isConnected && dialogEl) return dialogEl;

        modalHost = document.createElement('div');
        modalHost.id = 'kicklens-modal-host';
        modalShadow = modalHost.attachShadow({ mode: 'open' });

        modalShadow.innerHTML = `
            <style>${styles.MODAL_CSS}</style>
            <dialog id="kl-dialog" closedby="any" aria-labelledby="kl-dialog-title">
                <header class="kl-header">
                    <div class="kl-header-left">
                        <span class="kl-brand-mark">${icons.lens}</span>
                        <h1 class="kl-title" id="kl-dialog-title">KickLens · <span class="kl-title-slug" id="kl-title-slug">@channel</span></h1>
                    </div>
                    <div class="kl-header-right">
                        <div class="kl-conn-pill" id="kl-conn-pill">
                            <span class="kl-conn-dot" id="kl-conn-dot"></span>
                            <span id="kl-conn-label">Idle</span>
                        </div>
                        <button type="button" class="kl-icon-btn" id="kl-close-btn" aria-label="Close KickLens">
                            ${icons.close}
                        </button>
                    </div>
                </header>

                <nav class="kl-tabs" role="tablist" aria-label="KickLens views">
                    <button type="button" class="kl-tab" role="tab" data-tab="analytics" id="kl-tab-btn-analytics">${icons.activity} Live Analytics</button>
                    <button type="button" class="kl-tab" role="tab" data-tab="profile" id="kl-tab-btn-profile">${icons.users} Profile</button>
                    <button type="button" class="kl-tab" role="tab" data-tab="activity" id="kl-tab-btn-activity">${icons.shield} Activity</button>
                    <button type="button" class="kl-tab" role="tab" data-tab="chat" id="kl-tab-btn-chat">${icons.message} Chat Log</button>
                    <button type="button" class="kl-tab" role="tab" data-tab="raw" id="kl-tab-btn-raw">${icons.code} Raw JSON</button>
                </nav>

                <div class="kl-body">
                    <section class="kl-panel" role="tabpanel" id="kl-panel-analytics" aria-labelledby="kl-tab-btn-analytics"></section>
                    <section class="kl-panel" role="tabpanel" id="kl-panel-profile" aria-labelledby="kl-tab-btn-profile"></section>
                    <section class="kl-panel" role="tabpanel" id="kl-panel-activity" aria-labelledby="kl-tab-btn-activity">
                        <div class="kl-notice">
                            ${icons.info}
                            <span>Activity & moderation events are captured in real time while you have this channel open.</span>
                        </div>
                        <div class="kl-toolbar">
                            <div class="kl-toolbar-group" id="kl-activity-filters">
                                <button type="button" class="kl-chip active" data-act-filter="all">All</button>
                                <button type="button" class="kl-chip" data-act-filter="moderation">Moderation</button>
                                <button type="button" class="kl-chip" data-act-filter="subs">Subs & Gifts</button>
                                <button type="button" class="kl-chip" data-act-filter="channel">Channel</button>
                            </div>
                            <div class="kl-toolbar-group">
                                <span class="kl-count-note" id="kl-activity-count">0 events</span>
                                <button type="button" class="kl-btn" id="kl-act-export-csv">${icons.download} CSV</button>
                                <button type="button" class="kl-btn" id="kl-act-export-json">${icons.download} JSON</button>
                            </div>
                        </div>
                        <div class="kl-activity-list" id="kl-activity-list"></div>
                    </section>
                    <section class="kl-panel" role="tabpanel" id="kl-panel-chat" aria-labelledby="kl-tab-btn-chat">
                        <div class="kl-filter-card">
                            <input type="search" class="kl-input" id="kl-chat-search" placeholder="Search @username or message..." aria-label="Search chat log">
                            <div class="kl-toolbar">
                                <div class="kl-toolbar-group" id="kl-chat-filters">
                                    <button type="button" class="kl-chip" data-chat-filter="mods">Mods</button>
                                    <button type="button" class="kl-chip" data-chat-filter="subs">Subs</button>
                                    <button type="button" class="kl-chip" data-chat-filter="bots">Bots</button>
                                    <button type="button" class="kl-chip" data-chat-filter="emoji">Emoji / Emote Only</button>
                                </div>
                                <div class="kl-toolbar-group">
                                    <span class="kl-count-note" id="kl-chat-count">0 messages</span>
                                    <button type="button" class="kl-btn" id="kl-chat-export-csv">${icons.download} CSV</button>
                                    <button type="button" class="kl-btn" id="kl-chat-export-json">${icons.download} JSON</button>
                                </div>
                            </div>
                        </div>
                        <div class="kl-chat-box kl-scroll" id="kl-chat-list"></div>
                    </section>
                    <section class="kl-panel" role="tabpanel" id="kl-panel-raw" aria-labelledby="kl-tab-btn-raw">
                        <div class="kl-toolbar">
                            <div class="kl-toolbar-group" style="flex:1; min-width:200px;">
                                <input type="search" class="kl-input" id="kl-raw-filter" placeholder="Filter by event name (e.g. ChatMessage, Banned)..." aria-label="Filter raw events">
                            </div>
                            <div class="kl-toolbar-group">
                                <button type="button" class="kl-btn" id="kl-raw-pause">${icons.pause} Pause</button>
                                <button type="button" class="kl-btn" id="kl-raw-copy">${icons.copy} Copy Latest</button>
                                <button type="button" class="kl-btn" id="kl-raw-export">${icons.download} JSON</button>
                                <button type="button" class="kl-btn danger" id="kl-raw-clear">${icons.trash} Clear</button>
                            </div>
                        </div>
                        <div class="kl-count-note" id="kl-raw-count">0 events buffered (max 500)</div>
                        <div class="kl-raw-box kl-scroll" id="kl-raw-list"></div>
                    </section>
                </div>
                <div class="kl-toast" id="kl-toast" role="status" aria-live="polite"></div>
            </dialog>
        `;

        document.body.appendChild(modalHost);
        dialogEl = modalShadow.getElementById('kl-dialog');

        // Fallback light-dismiss for browsers without <dialog closedby="any">
        if (!('closedBy' in HTMLDialogElement.prototype)) {
            let pressedOutside = false;
            const outside = (e) => {
                const r = dialogEl.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            dialogEl.addEventListener('pointerdown', (e) => {
                pressedOutside = outside(e);
            });
            dialogEl.addEventListener('pointerup', (e) => {
                if (pressedOutside && outside(e)) dialogEl.close();
            });
        }

        dialogEl.addEventListener('close', () => {
            dialogEl.returnValue = '';
            state.ui.modalOpen = false;
        });

        modalShadow.getElementById('kl-close-btn').addEventListener('click', () => {
            dialogEl.close();
        });

        modalShadow.querySelectorAll('.kl-tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                switchTab(btn.getAttribute('data-tab'));
            });
        });

        // Activity filters & exports
        modalShadow.querySelectorAll('[data-act-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.ui.activityFilter = btn.getAttribute('data-act-filter');
                syncActivityFilterChips();
                renderActivityTab();
            });
        });
        modalShadow.getElementById('kl-act-export-csv').addEventListener('click', () => {
            const ok = KL.exportActivity('csv', getFilteredActivity());
            showToast(ok ? 'Activity exported as CSV' : 'Export failed');
        });
        modalShadow.getElementById('kl-act-export-json').addEventListener('click', () => {
            const ok = KL.exportActivity('json', getFilteredActivity());
            showToast(ok ? 'Activity exported as JSON' : 'Export failed');
        });

        // Chat filters & exports
        const chatSearch = modalShadow.getElementById('kl-chat-search');
        chatSearch.value = state.ui.chatFilters.text;
        chatSearch.addEventListener('input', (e) => {
            state.ui.chatFilters.text = e.target.value.toLowerCase();
            scheduleRender('chat', renderChatTab);
        });
        modalShadow.querySelectorAll('[data-chat-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-chat-filter');
                state.ui.chatFilters[key] = !state.ui.chatFilters[key];
                syncChatFilterChips();
                renderChatTab();
            });
        });
        modalShadow.getElementById('kl-chat-export-csv').addEventListener('click', () => {
            const ok = KL.exportChatLog('csv', getFilteredChat());
            showToast(ok ? 'Chat log exported as CSV' : 'Export failed');
        });
        modalShadow.getElementById('kl-chat-export-json').addEventListener('click', () => {
            const ok = KL.exportChatLog('json', getFilteredChat());
            showToast(ok ? 'Chat log exported as JSON' : 'Export failed');
        });

        // Raw JSON controls
        const rawFilter = modalShadow.getElementById('kl-raw-filter');
        rawFilter.value = state.ui.rawFilter;
        rawFilter.addEventListener('input', (e) => {
            state.ui.rawFilter = e.target.value.toLowerCase();
            scheduleRender('raw', renderRawTab);
        });
        modalShadow.getElementById('kl-raw-pause').addEventListener('click', () => {
            state.rawPaused = !state.rawPaused;
            syncRawPauseBtn();
            showToast(state.rawPaused ? 'Raw stream paused' : 'Raw stream resumed');
            if (!state.rawPaused) renderRawTab();
        });
        modalShadow.getElementById('kl-raw-copy').addEventListener('click', async () => {
            const list = getFilteredRaw();
            if (list.length === 0) {
                showToast('No events to copy');
                return;
            }
            try {
                await navigator.clipboard.writeText(JSON.stringify(list[0], null, 2));
                showToast('Latest event copied');
            } catch {
                showToast('Clipboard blocked by browser');
            }
        });
        modalShadow.getElementById('kl-raw-export').addEventListener('click', () => {
            const ok = KL.exportRawJson(getFilteredRaw());
            showToast(ok ? 'Raw JSON exported' : 'Export failed');
        });
        modalShadow.getElementById('kl-raw-clear').addEventListener('click', () => {
            state.analytics.rawEvents = [];
            renderRawTab();
            showToast('Raw event buffer cleared');
        });

        return dialogEl;
    }

    function syncActivityFilterChips() {
        if (!modalShadow) return;
        modalShadow.querySelectorAll('[data-act-filter]').forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-act-filter') === state.ui.activityFilter);
        });
    }

    function syncChatFilterChips() {
        if (!modalShadow) return;
        modalShadow.querySelectorAll('[data-chat-filter]').forEach((btn) => {
            const key = btn.getAttribute('data-chat-filter');
            btn.classList.toggle('active', Boolean(state.ui.chatFilters[key]));
        });
    }

    function syncRawPauseBtn() {
        if (!modalShadow) return;
        const btn = modalShadow.getElementById('kl-raw-pause');
        if (!btn) return;
        btn.classList.toggle('active', state.rawPaused);
        btn.innerHTML = state.rawPaused ? `${icons.play} Resume` : `${icons.pause} Pause`;
    }

    function switchTab(tabId) {
        if (!modalShadow) return;
        const tabs = ['analytics', 'profile', 'activity', 'chat', 'raw'];
        if (!tabs.includes(tabId)) tabId = 'analytics';
        state.ui.activeTab = tabId;

        tabs.forEach((t) => {
            const btn = modalShadow.getElementById(`kl-tab-btn-${t}`);
            const panel = modalShadow.getElementById(`kl-panel-${t}`);
            const active = t === tabId;
            if (btn) {
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-selected', String(active));
            }
            if (panel) {
                panel.classList.toggle('active', active);
            }
        });

        if (tabId === 'analytics') renderAnalyticsTab();
        else if (tabId === 'profile') renderProfileTab();
        else if (tabId === 'activity') renderActivityTab();
        else if (tabId === 'chat') renderChatTab();
        else if (tabId === 'raw') renderRawTab();
    }

    function openModal(initialTab = null) {
        if (!state.currentChannel) return;
        const dialog = ensureModal();
        updateHeaderStatus();
        syncActivityFilterChips();
        syncChatFilterChips();
        syncRawPauseBtn();

        if (!dialog.open) {
            dialog.showModal();
            state.ui.modalOpen = true;
        }
        switchTab(initialTab || state.ui.activeTab || 'analytics');
    }

    function closeModal() {
        if (dialogEl && dialogEl.open) {
            dialogEl.close();
        }
        state.ui.modalOpen = false;
    }

    function kpiCard(label, value, tooltip, extraClass = '', cardClass = '') {
        return `
            <div class="kl-card ${cardClass}">
                <div class="kl-card-head">
                    <span class="kl-label">${KL.escapeHtml(label)}</span>
                    <span class="kl-help" tabindex="0" aria-label="${KL.escapeHtml(tooltip)}">
                        ${icons.help}
                        <span class="kl-tooltip">${KL.escapeHtml(tooltip)}</span>
                    </span>
                </div>
                <div class="kl-value ${extraClass}">${KL.escapeHtml(value)}</div>
            </div>
        `;
    }

    function renderAnalyticsTab() {
        if (!state.ui.modalOpen || state.ui.activeTab !== 'analytics' || !modalShadow) return;
        const panel = modalShadow.getElementById('kl-panel-analytics');
        if (!panel) return;

        const a = state.analytics;
        const now = Date.now();
        const elapsedMs = Math.max(now - a.startTime, 0);
        const elapsedMin = Math.max(elapsedMs / 60000, 0.01);
        const avgCCV = a.updateCount > 0 ? Math.round(a.totalViewerCount / a.updateCount) : 0;
        const wpm = a.totalWordsCount / elapsedMin;
        const mpm = a.messageCount / elapsedMin;
        const sessionEng = avgCCV > 0 ? (a.uniqueUsernames.size / avgCCV) * 100 : 0;
        const engPct = KL.calculateEngagementRate(a);
        const gaugeColor = KL.getEngagementColor(engPct);

        const sortedChatters = Array.from(a.topUsernames.entries())
            .sort((x, y) => y[1] - x[1])
            .slice(0, 5);
        const maxMsgs = sortedChatters.length > 0 ? sortedChatters[0][1] : 1;

        const ccvChart = charts.renderSparklineSvg(a.ccvHistory, {
            color: '#53fc18',
            fillId: 'kl-grad-ccv',
            label: 'Live Viewers CCV',
            emptyText: state.channelData?.livestream ? 'Sampling viewers...' : 'Channel is offline',
            formatValue: (v) => KL.formatCompactNum(v)
        });

        const engChart = charts.renderSparklineSvg(a.engagementHistory, {
            color: '#38bdf8',
            fillId: 'kl-grad-eng',
            unit: '%',
            label: '3-Min Engagement Rate',
            emptyText: 'Sampling engagement...',
            formatValue: (v) => `${Number(v).toFixed(1)}%`
        });

        const trendHtml = a.engagementTrend.length > 0
            ? [...a.engagementTrend].reverse().map((t) => {
                const c = KL.getEngagementColor(parseFloat(t.pct));
                return `<div class="kl-list-row"><span style="color:#a9adb5;">${KL.escapeHtml(t.time)}</span><strong style="color:${c};">${KL.escapeHtml(t.pct)}%</strong></div>`;
            }).join('')
            : `<div style="font-size:12px; color:#757981; margin-top:8px;">First snapshot records after 3m.</div>`;

        const chattersHtml = sortedChatters.length > 0
            ? sortedChatters.map(([user, count], i) => {
                const width = Math.max((count / maxMsgs) * 100, 6);
                return `
                    <div class="kl-chatter-row">
                        <div class="kl-list-row">
                            <span class="kl-chatter-name">${i + 1}. ${KL.escapeHtml(user)}</span>
                            <strong style="color:#53fc18;">${KL.formatNum(count)}</strong>
                        </div>
                        <div class="kl-chatter-bar-track">
                            <div class="kl-chatter-bar-fill" style="width:${width.toFixed(1)}%;"></div>
                        </div>
                    </div>
                `;
            }).join('')
            : `<div style="font-size:12px; color:#757981; margin-top:8px;">Waiting for chatters...</div>`;

        panel.innerHTML = `
            <div class="kl-toolbar">
                <span class="kl-section-title" style="margin:0;">Session Metrics</span>
                <div class="kl-toolbar-group">
                    <button type="button" class="kl-btn" id="kl-an-export-csv">${icons.download} Export CSV</button>
                    <button type="button" class="kl-btn primary" id="kl-an-export-json">${icons.download} Export JSON</button>
                </div>
            </div>

            <div class="kl-grid-4">
                ${kpiCard('Duration', KL.formatDuration(elapsedMs), 'Total time tracking this channel session.')}
                ${kpiCard('Live Viewers', KL.formatNum(a.currentCCV), 'Current concurrent viewers (CCV).', 'green')}
                ${kpiCard('Peak Viewers', KL.formatNum(a.peakViewerCount), 'Highest CCV recorded during this session.')}
                ${kpiCard('Avg Viewers', KL.formatNum(avgCCV), 'Average CCV across 15s samples.')}
                ${kpiCard('Messages', KL.formatNum(a.messageCount), 'Total non-bot chat messages captured.')}
                ${kpiCard('Unique Chatters', KL.formatNum(a.uniqueUsernames.size), 'Distinct non-bot users who sent a message.')}
                ${kpiCard('Words / Min', KL.formatNum(Math.round(wpm)), 'Average chat words per minute.')}
                ${kpiCard('Msgs / Min', KL.formatNum(Math.round(mpm)), 'Average chat messages per minute.')}
            </div>

            <div class="kl-grid-2">
                ${kpiCard('Session Eng. (Headcount)', `${sessionEng.toFixed(1)}%`, 'Unique chatters divided by average viewers.', 'green', 'accent-green')}
                ${kpiCard('3-Min Eng. (Quality)', `${engPct.toFixed(1)}%`, 'Weighted score over the last 3 minutes (sentences weigh more than emotes).', 'cyan', 'accent-cyan')}
            </div>

            <div class="kl-grid-2">
                <div class="kl-card">
                    <div class="kl-card-head">
                        <span class="kl-label">Viewer Trend (CCV)</span>
                        <span class="kl-count-note">${a.ccvHistory.length} pts</span>
                    </div>
                    ${ccvChart}
                </div>
                <div class="kl-card">
                    <div class="kl-card-head">
                        <span class="kl-label">Engagement Trend (3m)</span>
                        <span class="kl-count-note">${a.engagementHistory.length} pts</span>
                    </div>
                    ${engChart}
                </div>
            </div>

            <div class="kl-grid-3">
                <div class="kl-card">
                    <div class="kl-card-head"><span class="kl-label">Quality Speedometer</span></div>
                    ${charts.renderSpeedometerSvg(engPct, gaugeColor)}
                </div>
                <div class="kl-card">
                    <div class="kl-card-head"><span class="kl-label">3-Min History</span></div>
                    <div class="kl-list">${trendHtml}</div>
                </div>
                <div class="kl-card">
                    <div class="kl-card-head"><span class="kl-label">Top Chatters</span></div>
                    <div class="kl-list">${chattersHtml}</div>
                </div>
            </div>
        `;

        panel.querySelector('#kl-an-export-csv').addEventListener('click', () => {
            showToast(KL.exportAnalytics('csv') ? 'Analytics exported as CSV' : 'Export failed');
        });
        panel.querySelector('#kl-an-export-json').addEventListener('click', () => {
            showToast(KL.exportAnalytics('json') ? 'Analytics exported as JSON' : 'Export failed');
        });
    }

    function buildSocialLinks(user) {
        const entries = [
            ['X / Twitter', user.twitter, (v) => `https://x.com/${v}`],
            ['YouTube', user.youtube, (v) => `https://youtube.com/${v.startsWith('@') ? v : '@' + v}`],
            ['Instagram', user.instagram, (v) => `https://instagram.com/${v}`],
            ['TikTok', user.tiktok, (v) => `https://tiktok.com/@${v.replace(/^@/, '')}`],
            ['Discord', user.discord, (v) => `https://discord.gg/${v}`],
            ['Facebook', user.facebook, (v) => `https://facebook.com/${v}`]
        ];
        const links = [];
        for (const [label, raw, toUrl] of entries) {
            if (!raw || typeof raw !== 'string') continue;
            const handle = raw.trim();
            if (!handle) continue;
            const href = /^https?:\/\//i.test(handle) ? handle : toUrl(handle);
            links.push(`<a class="kl-social-link" href="${KL.escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${KL.escapeHtml(label)} ${icons.external}</a>`);
        }
        return links.join('');
    }

    function renderProfileTab() {
        if (!state.ui.modalOpen || state.ui.activeTab !== 'profile' || !modalShadow) return;
        const panel = modalShadow.getElementById('kl-panel-profile');
        if (!panel) return;

        const data = state.channelData;
        if (!data) {
            panel.innerHTML = `<div class="kl-empty">Loading channel profile...</div>`;
            return;
        }

        const user = data.user || {};
        const cr = data.chatroom || {};
        const cs = state.chatSettings || {};
        const ls = data.livestream || null;
        const displayName = user.username || data.slug || state.currentChannel;
        const initial = String(displayName).charAt(0).toUpperCase() || 'K';
        const avatarUrl = typeof user.profile_pic === 'string' && /^https?:\/\//i.test(user.profile_pic) ? user.profile_pic : '';
        const socialsHtml = buildSocialLinks(user);
        const boolIcon = (val) => (val ? icons.check : icons.x);

        const slowOn = Boolean(cr.slow_mode?.enabled ?? cr.slow_mode);
        const followersOn = Boolean(cs.followers_only_mode?.enabled ?? cr.followers_mode?.enabled ?? cr.followers_mode);
        const followersMin = cs.followers_only_mode?.duration_seconds
            ? KL.formatSecondsDuration(cs.followers_only_mode.duration_seconds)
            : `${cr.following_min_duration || 0}m`;
        const subsOn = Boolean(cr.subscribers_mode?.enabled ?? cr.subscribers_mode);
        const emotesOn = Boolean(cs.emotes_only_mode?.enabled ?? cr.emotes_mode?.enabled ?? cr.emotes_mode);
        const linksAllowed = cs.allow_links?.enabled;
        const minAgeOn = Boolean(cs.minimum_account_age?.enabled);
        const minAgeStr = minAgeOn ? KL.formatSecondsDuration(cs.minimum_account_age.duration_seconds) : 'Off';

        const categoryName = ls?.categories?.[0]?.name || data.recent_categories?.[0]?.name || '—';
        const recentCats = Array.isArray(data.recent_categories)
            ? data.recent_categories.slice(0, 6).map((c) => c.name).filter(Boolean).join(', ')
            : 'N/A';

        let uptimeStr = 'Offline';
        if (ls?.created_at) {
            const started = new Date(ls.created_at.includes('T') ? ls.created_at : `${ls.created_at.replace(' ', 'T')}Z`);
            if (!Number.isNaN(started.getTime())) {
                uptimeStr = KL.formatDuration(Date.now() - started.getTime());
            }
        }

        const rulesText = typeof cs.rules === 'string' && cs.rules.trim() ? cs.rules.trim() : '';

        panel.innerHTML = `
            <div class="kl-profile-hero">
                ${avatarUrl
                    ? `<img src="${KL.escapeHtml(avatarUrl)}" alt="${KL.escapeHtml(displayName)}" class="kl-avatar" id="kl-profile-avatar"><div class="kl-avatar-fallback" id="kl-profile-avatar-fallback" style="display:none;">${KL.escapeHtml(initial)}</div>`
                    : `<div class="kl-avatar-fallback">${KL.escapeHtml(initial)}</div>`}
                <div style="min-width:0; flex:1;">
                    <div class="kl-profile-name-row">
                        <h2 class="kl-profile-name">${KL.escapeHtml(displayName)}</h2>
                        ${data.verified ? `<span title="Verified">${icons.verified}</span>` : ''}
                        ${data.is_affiliate ? `<span class="kl-pill cyan">Affiliate</span>` : ''}
                        <span class="kl-pill ${ls ? 'green' : 'neutral'}">${ls ? 'Live' : 'Offline'}</span>
                        ${data.is_banned ? `<span class="kl-pill red">Banned</span>` : ''}
                    </div>
                    <p class="kl-bio">${KL.escapeHtml(user.bio || 'No bio provided.')}</p>
                    ${socialsHtml ? `<div class="kl-socials">${socialsHtml}</div>` : ''}
                </div>
            </div>

            <div class="kl-grid-4">
                <div class="kl-card"><div class="kl-label">Followers</div><div class="kl-value green">${KL.formatNum(KL.getFollowersCount(data))}</div></div>
                <div class="kl-card"><div class="kl-label">Account Status</div><div class="kl-value ${data.is_banned ? 'red' : 'green'}">${data.is_banned ? 'Banned' : 'Active'}</div></div>
                <div class="kl-card"><div class="kl-label">Stream Uptime</div><div class="kl-value sm">${KL.escapeHtml(uptimeStr)}</div></div>
                <div class="kl-card"><div class="kl-label">Category</div><div class="kl-value sm">${KL.escapeHtml(categoryName)}${ls?.language ? ` · <span style="color:#a9adb5;">${KL.escapeHtml(ls.language)}</span>` : ''}</div></div>
            </div>

            <h3 class="kl-section-title">${icons.shield} Features & Permissions</h3>
            <div class="kl-grid-4">
                <div class="kl-card kl-bool-row"><span class="kl-label">Subs Enabled</span>${boolIcon(data.subscription_enabled)}</div>
                <div class="kl-card kl-bool-row"><span class="kl-label">VODs Saved</span>${boolIcon(data.vod_enabled)}</div>
                <div class="kl-card kl-bool-row"><span class="kl-label">Can Host</span>${boolIcon(data.can_host)}</div>
                <div class="kl-card kl-bool-row"><span class="kl-label">Muted</span>${boolIcon(data.muted)}</div>
            </div>

            <h3 class="kl-section-title">${icons.message} Chatroom Rules & Settings</h3>
            <div class="kl-grid-3">
                <div class="kl-card"><div class="kl-label">Slow Mode</div><div class="kl-value sm">${slowOn ? `<span style="color:#53fc18;">On</span> (${KL.escapeHtml(cr.message_interval || 0)}s)` : 'Off'}</div></div>
                <div class="kl-card"><div class="kl-label">Followers Only</div><div class="kl-value sm">${followersOn ? `<span style="color:#53fc18;">On</span> (${KL.escapeHtml(followersMin)})` : 'Off'}</div></div>
                <div class="kl-card"><div class="kl-label">Subscribers Only</div><div class="kl-value sm">${subsOn ? '<span style="color:#53fc18;">On</span>' : 'Off'}</div></div>
                <div class="kl-card"><div class="kl-label">Emotes Only</div><div class="kl-value sm">${emotesOn ? '<span style="color:#53fc18;">On</span>' : 'Off'}</div></div>
                <div class="kl-card"><div class="kl-label">Allow Links</div><div class="kl-value sm">${linksAllowed === undefined ? 'Unknown' : linksAllowed ? '<span style="color:#53fc18;">Yes</span>' : '<span style="color:#f87171;">No</span>'}</div></div>
                <div class="kl-card"><div class="kl-label">Min Account Age</div><div class="kl-value sm">${minAgeOn ? `<span style="color:#53fc18;">${KL.escapeHtml(minAgeStr)}</span>` : 'Off'}</div></div>
            </div>

            ${rulesText ? `
                <details class="kl-rules-details">
                    <summary>Channel Chat Rules</summary>
                    <p class="kl-rules-text">${KL.escapeHtml(rulesText)}</p>
                </details>
            ` : ''}

            <h3 class="kl-section-title">${icons.code} API & Metadata</h3>
            <div class="kl-grid-4">
                <div class="kl-card"><div class="kl-label">Channel ID</div><div class="kl-value mono">${KL.escapeHtml(data.id ?? 'N/A')}</div></div>
                <div class="kl-card"><div class="kl-label">User ID</div><div class="kl-value mono">${KL.escapeHtml(data.user_id ?? user.id ?? 'N/A')}</div></div>
                <div class="kl-card"><div class="kl-label">Chatroom ID</div><div class="kl-value mono">${KL.escapeHtml(cr.id ?? 'N/A')}</div></div>
                <div class="kl-card"><div class="kl-label">Name Updated</div><div class="kl-value sm">${KL.escapeHtml(KL.formatDate(data.name_updated_at))}</div></div>
            </div>
            <div class="kl-card">
                <div class="kl-label" style="margin-bottom:4px;">Recent Categories</div>
                <div style="font-size:13px; color:#d1d6de;">${KL.escapeHtml(recentCats)}</div>
            </div>
        `;

        const avatarImg = panel.querySelector('#kl-profile-avatar');
        const avatarFallback = panel.querySelector('#kl-profile-avatar-fallback');
        if (avatarImg && avatarFallback) {
            avatarImg.addEventListener('error', () => {
                avatarImg.style.display = 'none';
                avatarFallback.style.display = 'flex';
            });
        }
    }

    function getFilteredActivity() {
        const filter = state.ui.activityFilter;
        if (filter === 'all') return state.activity;
        return state.activity.filter((item) => item.category === filter);
    }

    function renderActivityTab() {
        if (!state.ui.modalOpen || state.ui.activeTab !== 'activity' || !modalShadow) return;
        const listEl = modalShadow.getElementById('kl-activity-list');
        const countEl = modalShadow.getElementById('kl-activity-count');
        if (!listEl) return;

        const filtered = getFilteredActivity();
        if (countEl) countEl.textContent = `${filtered.length} event${filtered.length === 1 ? '' : 's'}`;

        if (filtered.length === 0) {
            listEl.innerHTML = `<div class="kl-empty">No activity events match the selected filter yet.</div>`;
            return;
        }

        listEl.innerHTML = filtered.map((item) => {
            const actorPill = item.actor
                ? `<span class="kl-pill ${item.isAi ? 'cyan' : item.category === 'moderation' ? 'red' : 'neutral'}" style="margin-left:6px; vertical-align:middle;">${item.isAi ? 'AI AutoMod' : KL.escapeHtml(item.actor)}</span>`
                : '';
            const reasonsHtml = Array.isArray(item.reasons) && item.reasons.length > 0
                ? `<div class="kl-reason-tags">${item.reasons.map((r) => `<span class="kl-reason-tag">${KL.escapeHtml(r)}</span>`).join('')}</div>`
                : '';
            const quoteHtml = item.quotedContent !== undefined && item.quotedContent !== null
                ? `<div class="kl-activity-quote">"${formatChatContent(item.quotedContent)}"</div>`
                : item.unavailableNote
                    ? `<div class="kl-activity-quote" style="color:#8e939a; border-left-color:#51555c;">${KL.escapeHtml(item.unavailableNote)}</div>`
                    : '';

            return `
                <div class="kl-activity-item" style="border-left-color:${KL.escapeHtml(item.color)};">
                    <span class="kl-activity-time">${KL.escapeHtml(item.time)}</span>
                    <div class="kl-activity-body">
                        <span class="kl-activity-text">${KL.escapeHtml(item.text)}${actorPill}</span>
                        ${reasonsHtml}
                        ${quoteHtml}
                    </div>
                </div>
            `;
        }).join('');
    }

    function getFilteredChat() {
        const { text, mods, subs, bots, emoji } = state.ui.chatFilters;
        const hasRoleFilter = mods || subs || bots;
        return state.analytics.chatLog.filter((msg) => {
            if (text && !msg.lowerUsername.includes(text) && !msg.content.toLowerCase().includes(text)) {
                return false;
            }
            if (emoji && !msg.isEmoji) return false;
            if (hasRoleFilter) {
                if (!((mods && msg.isMod) || (subs && msg.isSub) || (bots && msg.isBot))) {
                    return false;
                }
            }
            return true;
        });
    }

    function formatChatContent(content) {
        const clean = String(content || '').trim().replace(/[\r\n]+/g, ' ');
        const safe = KL.escapeHtml(clean);
        return safe.replace(
            /\[emote:(\d+):([^\]]+)\]/g,
            '<img class="kl-emote" src="https://files.kick.com/emotes/$1/fullsize" alt="$2" title="$2" loading="lazy">'
        );
    }

    function renderChatTab() {
        if (!state.ui.modalOpen || state.ui.activeTab !== 'chat' || !modalShadow) return;
        const listEl = modalShadow.getElementById('kl-chat-list');
        const countEl = modalShadow.getElementById('kl-chat-count');
        if (!listEl) return;

        const filtered = getFilteredChat();
        if (countEl) countEl.textContent = `${filtered.length} of ${state.analytics.chatLog.length} messages`;

        if (state.analytics.chatLog.length === 0) {
            listEl.innerHTML = `<div class="kl-empty">Waiting for live chat messages...</div>`;
            return;
        }
        if (filtered.length === 0) {
            listEl.innerHTML = `<div class="kl-empty">No messages match your filters.</div>`;
            return;
        }

        const display = filtered.slice(0, 200);
        let html = display.map((msg) => {
            let badges = '';
            if (msg.isMod) badges += `<span class="kl-role-badge mod">MOD</span>`;
            if (msg.isSub) badges += `<span class="kl-role-badge sub">SUB</span>`;
            if (msg.isBot) badges += `<span class="kl-role-badge bot">BOT</span>`;
            return `
                <div class="kl-chat-row">
                    <span class="kl-chat-ts">${KL.escapeHtml(msg.timestamp)}</span>
                    ${badges}
                    <strong style="color:${KL.sanitizeColor(msg.color)}; margin-right:5px;">${KL.escapeHtml(msg.username)}:</strong>
                    <span style="color:#e0e4eb;">${formatChatContent(msg.content)}</span>
                </div>
            `;
        }).join('');

        if (filtered.length > 200) {
            html += `<div class="kl-count-note" style="text-align:center; padding:8px 0;">Showing newest 200 of ${filtered.length} matches. Export to view all.</div>`;
        }
        listEl.innerHTML = html;
    }

    function getFilteredRaw() {
        const q = state.ui.rawFilter;
        if (!q) return state.analytics.rawEvents;
        return state.analytics.rawEvents.filter((item) =>
            String(item.event || '').toLowerCase().includes(q)
        );
    }

    function renderRawTab() {
        if (!state.ui.modalOpen || state.ui.activeTab !== 'raw' || !modalShadow) return;
        const listEl = modalShadow.getElementById('kl-raw-list');
        const countEl = modalShadow.getElementById('kl-raw-count');
        if (!listEl) return;

        const filtered = getFilteredRaw();
        if (countEl) {
            const pauseNote = state.rawPaused ? ' · PAUSED' : '';
            countEl.textContent = `${filtered.length} matching (${state.analytics.rawEvents.length} buffered, max 500)${pauseNote}`;
        }

        if (filtered.length === 0) {
            listEl.innerHTML = `<div class="kl-empty">${state.analytics.rawEvents.length === 0 ? 'Waiting for real-time events...' : 'No events match your filter.'}</div>`;
            return;
        }

        const display = filtered.slice(0, 100);
        listEl.innerHTML = display.map((item) => `
            <div class="kl-raw-item">
                <div class="kl-raw-head">
                    <span class="kl-raw-event">${KL.escapeHtml(item.event || 'event')}</span>
                    <span class="kl-raw-ts">${KL.escapeHtml(item.timestamp)}</span>
                </div>
                <pre class="kl-raw-pre">${KL.escapeHtml(JSON.stringify(item.payload, null, 2))}</pre>
            </div>
        `).join('');
    }

    function getChatNotifBadge(entry) {
        if (entry.eventName?.includes('UserBannedEvent') || entry.eventName?.includes('ChatroomClearEvent')) {
            return { label: entry.actor || 'Mod', cls: 'ban' };
        }
        if (entry.eventName?.includes('MessageDeletedEvent')) {
            if (entry.isAi) return { label: 'AI AutoMod', cls: 'ai' };
            return { label: entry.actor || 'Mod', cls: 'mod' };
        }
        if (entry.category === 'moderation') {
            return { label: entry.actor || 'Mod', cls: 'mod' };
        }
        if (entry.category === 'subs') {
            return { label: 'Sub / Gift', cls: 'subs' };
        }
        return { label: 'Channel', cls: 'channel' };
    }

    function updateChatNotifsPosition() {
        if (!chatNotifsHost || !chatNotifsHost.isConnected) return;
        const footer = document.getElementById('chatroom-footer');
        const bottomPx = footer && footer.offsetHeight > 0 ? footer.offsetHeight + 8 : 136;
        chatNotifsHost.style.bottom = `${bottomPx}px`;
    }

    function ensureChatNotifsHost() {
        const container = document.getElementById('channel-chatroom');
        if (!container) return null;

        if (window.getComputedStyle(container).position === 'static') {
            container.style.position = 'relative';
        }

        if (!chatNotifsHost || !chatNotifsHost.isConnected || chatNotifsHost.parentElement !== container) {
            chatNotifsHost = document.createElement('div');
            chatNotifsHost.id = 'kicklens-chat-notifs-host';
            chatNotifsShadow = chatNotifsHost.attachShadow({ mode: 'open' });
            const styleEl = document.createElement('style');
            styleEl.textContent = styles.CHAT_NOTIFS_CSS;
            chatNotifsShadow.appendChild(styleEl);
            container.appendChild(chatNotifsHost);
            activeNotifs = [];
        }

        updateChatNotifsPosition();
        return chatNotifsShadow;
    }

    function dismissNotifRecord(rec) {
        if (!rec || rec.removed) return;
        rec.removed = true;
        if (rec.timer) {
            clearTimeout(rec.timer);
            rec.timer = null;
        }
        activeNotifs = activeNotifs.filter((item) => item !== rec);
        rec.el.classList.add('leaving');
        setTimeout(() => {
            rec.el.remove();
        }, 180);
    }

    function startNotifTimer(rec) {
        if (rec.timer) clearTimeout(rec.timer);
        rec.startedAt = Date.now();
        rec.timer = setTimeout(() => dismissNotifRecord(rec), rec.remainingMs);
    }

    function pauseNotifTimer(rec) {
        if (!rec.timer) return;
        clearTimeout(rec.timer);
        rec.timer = null;
        const elapsed = Date.now() - rec.startedAt;
        rec.remainingMs = Math.max(1500, rec.remainingMs - elapsed);
    }

    function pushChatNotification(entry) {
        if (!entry || !state.currentChannel) return;
        if (!state.settings.showChatNotifications) return;
        if (state.settings.chatNotificationScope === 'moderation' && entry.category !== 'moderation') {
            return;
        }

        const shadow = ensureChatNotifsHost();
        if (!shadow) return;

        // Evict oldest card when more than 4 are visible
        while (activeNotifs.length >= 4) {
            dismissNotifRecord(activeNotifs[0]);
        }

        const badge = getChatNotifBadge(entry);
        const card = document.createElement('div');
        card.className = 'kl-cn-card';
        card.style.borderLeftColor = entry.color || '#a9adb5';
        card.setAttribute('role', 'status');
        card.title = 'Click to view in KickLens Activity';

        const reasonsHtml = Array.isArray(entry.reasons) && entry.reasons.length > 0
            ? `<div class="kl-cn-reasons">${entry.reasons.map((r) => `<span class="kl-cn-reason">${KL.escapeHtml(r)}</span>`).join('')}</div>`
            : '';

        const quoteHtml = entry.quotedContent !== undefined && entry.quotedContent !== null
            ? `<div class="kl-cn-quote">"${formatChatContent(entry.quotedContent)}"</div>`
            : entry.unavailableNote
                ? `<div class="kl-cn-quote" style="color:#8e939a; border-left-color:#51555c;">${KL.escapeHtml(entry.unavailableNote)}</div>`
                : '';

        card.innerHTML = `
            <div class="kl-cn-head">
                <div class="kl-cn-meta">
                    <span class="kl-cn-pill ${badge.cls}">${KL.escapeHtml(badge.label)}</span>
                    <span class="kl-cn-time">${KL.escapeHtml(entry.time || '')}</span>
                </div>
                <button type="button" class="kl-cn-close" aria-label="Dismiss notification">×</button>
            </div>
            <div class="kl-cn-text">${KL.escapeHtml(entry.text || '')}</div>
            ${reasonsHtml}
            ${quoteHtml}
        `;

        const durationMs = entry.category === 'moderation' ? 12000 : 8000;
        const rec = {
            el: card,
            timer: null,
            startedAt: Date.now(),
            remainingMs: durationMs,
            removed: false
        };

        card.querySelector('.kl-cn-close').addEventListener('click', (e) => {
            e.stopPropagation();
            dismissNotifRecord(rec);
        });

        card.addEventListener('click', () => {
            openModal('activity');
        });

        card.addEventListener('mouseenter', () => pauseNotifTimer(rec));
        card.addEventListener('mouseleave', () => {
            if (!rec.removed) startNotifTimer(rec);
        });

        shadow.appendChild(card);
        activeNotifs.push(rec);
        startNotifTimer(rec);
    }

    function clearChatNotifications() {
        for (const rec of [...activeNotifs]) {
            if (rec.timer) clearTimeout(rec.timer);
            rec.removed = true;
            rec.el.remove();
        }
        activeNotifs = [];
        if (chatNotifsHost && chatNotifsHost.parentElement) {
            chatNotifsHost.remove();
        }
        chatNotifsHost = null;
        chatNotifsShadow = null;
    }

    KL.ui = {
        mountOrUpdateBadge,
        removeBadge,
        updateBadgeReadout,
        updateHeaderStatus,
        openModal,
        closeModal,
        pushChatNotification,
        clearChatNotifications,
        updateChatNotifsPosition,
        scheduleRender,
        renderAnalyticsTab,
        renderProfileTab,
        renderActivityTab,
        renderChatTab,
        renderRawTab
    };
})();

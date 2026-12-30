(() => {
    'use strict';

    let currentBots = [];
    let currentScope = 'all';
    let activeTabId = null;
    let toastTimer = null;

    function syncScopeUI(enabled, scope) {
        currentScope = scope === 'moderation' ? 'moderation' : 'all';
        const row = document.getElementById('notif-scope-row');
        if (row) row.classList.toggle('disabled', !enabled);
        document.querySelectorAll('.seg-btn[data-scope]').forEach((btn) => {
            const active = btn.getAttribute('data-scope') === currentScope;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    function showToast(msg) {
        const el = document.getElementById('popup-toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
    }

    function renderBots() {
        const container = document.getElementById('bot-chips');
        container.textContent = '';

        if (currentBots.length === 0) {
            const empty = document.createElement('span');
            empty.className = 'empty-chips';
            empty.textContent = 'No custom bots excluded.';
            container.appendChild(empty);
            return;
        }

        for (const bot of currentBots) {
            const chip = document.createElement('span');
            chip.className = 'chip';

            const label = document.createElement('span');
            label.textContent = bot;

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'chip-remove';
            removeBtn.setAttribute('aria-label', `Remove ${bot}`);
            removeBtn.textContent = '×';
            removeBtn.addEventListener('click', async () => {
                currentBots = currentBots.filter((b) => b !== bot);
                await saveBots();
                renderBots();
                showToast('Bot removed');
            });

            chip.append(label, removeBtn);
            container.appendChild(chip);
        }
    }

    async function saveBots() {
        try {
            await chrome.storage.local.set({ excludedBots: currentBots });
        } catch (err) {
            console.error('KickLens popup: Failed saving bots', err);
            showToast('Save failed');
        }
    }

    async function loadSettings() {
        try {
            const data = await chrome.storage.local.get([
                'excludedBots',
                'showInlineBadge',
                'showChatNotifications',
                'chatNotificationScope'
            ]);
            const rawBots = Array.isArray(data.excludedBots) ? data.excludedBots : [];
            currentBots = Array.from(new Set(rawBots.map((b) => String(b).trim().toLowerCase()).filter(Boolean)));
            const toggle = document.getElementById('toggle-inline-badge');
            toggle.checked = typeof data.showInlineBadge === 'boolean' ? data.showInlineBadge : true;

            const notifsToggle = document.getElementById('toggle-chat-notifs');
            const notifsEnabled = typeof data.showChatNotifications === 'boolean' ? data.showChatNotifications : true;
            notifsToggle.checked = notifsEnabled;
            syncScopeUI(notifsEnabled, data.chatNotificationScope);

            renderBots();
        } catch (err) {
            console.error('KickLens popup: Failed loading settings', err);
        }
    }

    async function loadActiveChannelStatus() {
        const idleEl = document.getElementById('idle-state');
        const liveEl = document.getElementById('live-state');
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.id) return;
            activeTabId = tab.id;
            const res = await chrome.tabs.sendMessage(tab.id, { type: 'KICKLENS_GET_STATUS' });
            if (!res?.channel) {
                idleEl.hidden = false;
                liveEl.hidden = true;
                return;
            }
            idleEl.hidden = true;
            liveEl.hidden = false;
            document.getElementById('channel-slug').textContent = `@${res.channel}`;
            document.getElementById('stat-ccv').textContent = Number(res.ccv || 0).toLocaleString();
            document.getElementById('stat-eng').textContent = `${Number(res.engagement || 0).toFixed(1)}%`;
            document.getElementById('stat-msgs').textContent = Number(res.messageCount || 0).toLocaleString();
            document.getElementById('status-dot').className = `status-dot ${res.realtimeStatus || ''}`;
            const connTag = document.getElementById('conn-tag');
            connTag.textContent = res.realtimeStatus === 'connected'
                ? (res.isLive ? 'Live' : 'Chat Only')
                : (res.realtimeStatus || 'Idle');
        } catch {
            idleEl.hidden = false;
            liveEl.hidden = true;
        }
    }

    document.addEventListener('DOMContentLoaded', async () => {
        await Promise.all([loadSettings(), loadActiveChannelStatus()]);

        document.getElementById('open-options-btn').addEventListener('click', () => {
            chrome.runtime.openOptionsPage();
        });
        document.getElementById('footer-settings-link').addEventListener('click', () => {
            chrome.runtime.openOptionsPage();
        });

        document.getElementById('open-modal-btn').addEventListener('click', async () => {
            if (!activeTabId) return;
            try {
                await chrome.tabs.sendMessage(activeTabId, { type: 'KICKLENS_OPEN_MODAL' });
                window.close();
            } catch {
                showToast('Reload Kick tab');
            }
        });

        document.getElementById('toggle-inline-badge').addEventListener('change', async (e) => {
            try {
                await chrome.storage.local.set({ showInlineBadge: e.target.checked });
                showToast('Saved');
            } catch {
                showToast('Save failed');
            }
        });

        document.getElementById('toggle-chat-notifs').addEventListener('change', async (e) => {
            const enabled = e.target.checked;
            syncScopeUI(enabled, currentScope);
            try {
                await chrome.storage.local.set({ showChatNotifications: enabled });
                showToast('Saved');
            } catch {
                showToast('Save failed');
            }
        });

        document.querySelectorAll('.seg-btn[data-scope]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const scope = btn.getAttribute('data-scope') === 'moderation' ? 'moderation' : 'all';
                const enabled = document.getElementById('toggle-chat-notifs').checked;
                syncScopeUI(enabled, scope);
                try {
                    await chrome.storage.local.set({ chatNotificationScope: scope });
                    showToast('Saved');
                } catch {
                    showToast('Save failed');
                }
            });
        });

        document.getElementById('add-bot-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('bot-input');
            const name = input.value.trim().replace(/^@/, '').toLowerCase();
            if (!name) return;
            if (!currentBots.includes(name)) {
                currentBots.push(name);
                await saveBots();
                renderBots();
                showToast(`Added ${name}`);
            }
            input.value = '';
        });
    });
})();

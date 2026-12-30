(() => {
    'use strict';

    let statusTimer = null;

    function showStatus(text) {
        const el = document.getElementById('status');
        if (!el) return;
        el.textContent = text;
        el.classList.add('visible');
        if (statusTimer) clearTimeout(statusTimer);
        statusTimer = setTimeout(() => {
            el.classList.remove('visible');
        }, 2200);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        const botListTextarea = document.getElementById('botList');
        const showInlineBadgeToggle = document.getElementById('showInlineBadge');
        const showChatNotifsToggle = document.getElementById('showChatNotifications');
        const chatNotifScopeSelect = document.getElementById('chatNotificationScope');
        const scopeRow = document.getElementById('scopeRow');
        const saveButton = document.getElementById('save');

        const syncScopeDisabled = () => {
            scopeRow.classList.toggle('disabled', !showChatNotifsToggle.checked);
        };
        showChatNotifsToggle.addEventListener('change', syncScopeDisabled);

        try {
            const result = await chrome.storage.local.get([
                'excludedBots',
                'showInlineBadge',
                'showChatNotifications',
                'chatNotificationScope'
            ]);
            if (Array.isArray(result.excludedBots)) {
                botListTextarea.value = result.excludedBots.join('\n');
            }
            showInlineBadgeToggle.checked = typeof result.showInlineBadge === 'boolean'
                ? result.showInlineBadge
                : true;
            showChatNotifsToggle.checked = typeof result.showChatNotifications === 'boolean'
                ? result.showChatNotifications
                : true;
            chatNotifScopeSelect.value = result.chatNotificationScope === 'moderation' ? 'moderation' : 'all';
            syncScopeDisabled();
        } catch (err) {
            console.error('KickLens settings: Failed to load settings', err);
            showStatus('Failed to load settings');
        }

        saveButton.addEventListener('click', async () => {
            const bots = Array.from(new Set(
                botListTextarea.value
                    .split('\n')
                    .map((s) => s.trim().replace(/^@/, '').toLowerCase())
                    .filter(Boolean)
            ));
            try {
                await chrome.storage.local.set({
                    excludedBots: bots,
                    showInlineBadge: showInlineBadgeToggle.checked,
                    showChatNotifications: showChatNotifsToggle.checked,
                    chatNotificationScope: chatNotifScopeSelect.value === 'moderation' ? 'moderation' : 'all'
                });
                botListTextarea.value = bots.join('\n');
                showStatus('Settings saved!');
            } catch (err) {
                console.error('KickLens settings: Failed to save settings', err);
                showStatus('Save failed');
            }
        });
    });
})();

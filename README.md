# KickLens — Stream Analyzer (v2.0)

A Chrome extension that gives you actual useful data on Kick.com channels. Viewer counts are boring — KickLens digs into engagement quality, live viewer & engagement trends, in-chat moderation alerts, searchable chat logs, and channel metadata that Kick doesn't surface anywhere in the UI.

Rebuilt in **v2.0** to match Kick's redesigned `next:` dark glass interface and new Centrifugo realtime chat stack.

---

## What it does

**Engagement Scoring & Live Sparklines**
Not all chat is equal. KickLens weights messages by effort so spam and emoji floods don't inflate your numbers. The score runs on a rolling 3-minute window relative to CCV, paired with live SVG sparkline charts for **Live Viewers (CCV)** and **3-Min Engagement (%)**, a quality speedometer, 3-minute trend history, and top chatters.

| Message Type | Points |
|---|---|
| Emoji / emote / symbol spam | 0.2 |
| 1–3 words | 1.0 |
| 4–7 words | 2.0 |
| 8+ words | 3.0 |

**In-Chat Moderation & Activity Notifications**
Live, dismissible glass alerts anchored cleanly inside Kick's chat panel right above the chat input (without touching Kick's message list):
- Bans, timeouts, unbans (with issuing moderator), and chat clears
- Deleted messages with recovered cached message text, inline Kick emotes, and AI AutoMod violated rule tags
- Subscriptions, gifted subs, Kicks gifts, channel reward redemptions, hosts, and title/settings updates
- Hover to pause auto-dismiss, click to jump straight to the Activity tab, or filter to **Moderation only** from the popup

**Searchable Chat Log**
Real-time, searchable chat history with filters for **Mods**, **Subs**, **Bots**, and **Emoji/Emote-only** messages, plus native Kick emote rendering.

**Moderation Log (Activity Tab)**
Filterable event feed (`All`, `Moderation`, `Subs & Gifts`, `Channel`) with automatic cross-channel deduplication.

**Profile Inspector**
Follower counts, live uptime, verified/affiliate status, social links, channel permissions, chatroom rules (slow mode, followers-only duration, subscribers-only, emotes-only, allow links, minimum account age, streamer chat rules), recent categories, and Channel / User / Chatroom IDs.

**Raw Event Debugger**
Dedicated **Raw JSON** tab streaming live Centrifugo/Pusher event payloads with event-name filtering, **Pause / Resume**, **Copy Latest**, and **Clear**.

**CSV & JSON Export**
One-click export for **Live Analytics**, **Activity Log**, **Chat Log**, and **Raw JSON** events.

**Toolbar Popup & Bot Filtering**
Check live channel stats, open the KickLens modal, toggle the inline header badge or in-chat notifications, switch between **All activity** and **Moderation only**, and manage your excluded bot list straight from the Chrome toolbar popup (or full Settings page).

---

## How it works

Kick retired its old static Pusher app key (`32cbd69e4b950bf97679`). KickLens v2.0 dynamically negotiates realtime connections using Kick's current endpoints:
- `POST https://web.kick.com/api/v1/realtime/channels/{channelId}/chat/connection` (with fallback to `/v1/realtime/connection`)
- `POST https://web.kick.com/api/v1/realtime/auth/connection` for Centrifugo JWT tokens (auto-refreshed before TTL expiry), with dynamic Pusher fallback if returned
- Subscribes to `chatrooms.{id}.v2`, `chatroom_{id}`, `chatrooms.{id}`, and `channel_{id}`
- Fetches channel metadata from `kick.com/api/v1/channels/{slug}` (`v2` fallback) and extended chat rules from `web.kick.com/api/v1/channels/{id}/chat/settings`
- Isolates all injected UI (header badge, modal `<dialog>`, and in-chat notifications) inside Shadow DOM inheriting Kick's `--edge-*` design tokens

---

## Files

| File | What it does |
|---|---|
| `manifest.json` | Manifest V3 config (`v2.0`), permissions (`storage`, `*://*.kick.com/*`), popup & content script declarations |
| `src/state.js` | Shared state, settings helpers, engagement scoring math, formatters, CSV/JSON exports, and SVG icons |
| `src/charts.js` | Pure SVG live sparkline charts (CCV & engagement) and semi-circular quality speedometer |
| `src/realtime.js` | Kick Centrifugo + dynamic Pusher realtime WebSocket client with heartbeat, token refresh, and reconnect backoff |
| `src/styles.js` | Shadow DOM stylesheets inheriting Kick's `--edge-*` dark glass tokens for badge, modal, and in-chat alerts |
| `src/ui.js` | Shadow DOM inline badge, native `<dialog>` 5-tab modal, and in-chat notification overlay controller |
| `src/content.js` | Channel SPA lifecycle, debounced DOM observer, API polling, event deduplication, and popup messaging |
| `popup.html/css/js` | Toolbar quick-settings popup with live channel status, notification toggles, and excluded bot chips |
| `settings.html/js` | Full options page for bulk excluded bot editing and display preferences |
| `CHROMEWEBSTORE.md` | Chrome Web Store listing copy, permission justifications, and release history |
| `LICENSE` | GNU General Public License v3.0 |

---

## Installation

1. Clone or download the repo
2. Go to `chrome://extensions/`
3. Turn on **Developer Mode** (top-right)
4. Click **Load unpacked** and select the project folder
5. Open any Kick.com channel

---

## Usage

- **The Header Badge** — Shows live connection status and 3-minute engagement rate next to Kick's Follow/Subscribe buttons (adapts to a compact pill on narrow viewports).
- **Insights Modal** — Click the header badge (or **Open KickLens Modal** in the toolbar popup) to switch between **Live Analytics**, **Profile**, **Activity**, **Chat Log**, and **Raw JSON**, or export data to CSV/JSON.
- **In-Chat Notifications** — Live moderation and channel alerts appear cleanly above Kick's chat input. Hover to pause, click `×` to dismiss, or click a card to open the Activity tab.
- **Toolbar Popup & Settings** — Click the KickLens toolbar icon to toggle the inline badge, toggle or filter in-chat notifications, and add/remove excluded bots (or open the full Settings page for bulk editing).

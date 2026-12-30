# Chrome Web Store Listing — KickLens: Stream Analyzer

> Last Updated: 2026-12-30

## Store Listing

**Extension Name** [REQUIRED]
KickLens: Stream Analyzer

**Short Description** [REQUIRED]
Instantly reveal hidden profile data, track live chat analytics, and access real-time moderation logs for kick.com.

**Detailed Description** [REQUIRED]
KickLens gives viewers, moderators, and streamers real-time stream analytics, channel profile details, live moderation alerts, and searchable chat logs directly on kick.com.

FEATURES
• Live Stream Analytics — Track session duration, concurrent viewers (CCV), peak and average viewers, message velocity (WPM and MPM), unique chatters, top chatters, and quality-weighted engagement scores with live viewer and engagement trend charts.
• In-Chat Activity & Moderation Notifications — See bans, timeouts, unbans, deleted messages (with recovered message text and AI AutoMod rule tags), subscriptions, gifted subs, Kicks gifts, and channel reward redemptions as sleek, dismissible alerts right inside Kick chat. Hover to pause, or filter to Moderation Only.
• Channel Profile & Hidden Metadata — View follower totals, live uptime, verified and affiliate badges, social links, channel permissions, chatroom rules (including slow mode, followers-only duration, link permissions, minimum account age, and streamer rules), plus Channel, User, and Chatroom IDs.
• Searchable & Filterable Chat Log — Filter live messages by username, keywords, Mods, Subs, Bots, or Emoji/Emote-only messages with Kick emotes rendered inline.
• Raw Event Inspector — Inspect live channel events with event-name filtering, pause/resume controls, and one-click copy.
• One-Click Export — Export your analytics summary, moderation and activity log, chat log, or raw event buffer as CSV or JSON files.
• Quick Toolbar Controls — Check live channel stats, open the full KickLens dashboard, toggle the inline header badge or in-chat alerts, and manage your excluded bot list straight from the browser toolbar.

HOW TO USE
1. Visit any live or offline channel page on kick.com.
2. Click the KickLens engagement badge next to the Follow and Subscribe buttons (or click the KickLens icon in your Chrome toolbar).
3. Switch between Live Analytics, Profile, Activity, Chat Log, and Raw JSON tabs, or export any session report to CSV or JSON.
4. Use the toolbar popup or Settings page to toggle in-chat notifications, switch between All Activity and Moderation Only alerts, and customize your excluded bots list.

PRIVACY
KickLens does not collect, sell, or transmit your personal data or browsing history. Your preferences (excluded bots and display toggles) stay stored locally on your device.

PERMISSIONS
• Storage — Saves your excluded bot list and display preferences locally on your device.
• Access to kick.com — Lets KickLens display its stream header badge, in-chat notifications, and analytics dashboard while you browse Kick channels, and fetch public channel information and live chat updates directly from Kick.

SUPPORT
Questions, feedback, or bug reports: visit https://stonedloser.com/kick/inspector/

Version 2.0 — Complete redesign matching Kick's new dark glass layout, live viewer and engagement trend charts, in-chat moderation and activity notifications, CSV/JSON export, and a quick-access toolbar popup.

**Category** [REQUIRED]
Social & Communication

**Single Purpose** [REQUIRED]
Displays real-time chat analytics, moderation notifications, and channel profile metadata for streams on kick.com.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `assets/icon128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | 🟡 Needs update | Capture v2.0 Live Analytics tab on kick.com |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | 🟡 Needs update | Capture v2.0 Activity tab & in-chat moderation alerts |
| Screenshot 3 [RECOMMENDED] | 1280×800 or 640×400 | 🟡 Needs update | Capture v2.0 Profile tab & toolbar popup |
| Small Promo Tile [RECOMMENDED] | 440×280 | 🟡 Needs update | Optional refresh for v2.0 look |

### Screenshot Notes
- Refresh store screenshots to show the new v2.0 interface matching Kick's redesigned layout so reviewers see the current UI.
- Highlight the Live Analytics sparkline charts, the in-chat moderation notification overlay, the Activity tab, and the toolbar quick-settings popup.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Stores the user's custom excluded bot usernames, inline header badge visibility toggle, and in-chat notification preferences locally on the user's device. |
| `*://*.kick.com/*` | host_permissions | Required to display the KickLens stream header badge, analytics overlay, and in-chat notifications on Kick channel pages, and to request public channel metadata, chatroom rules, and live chat updates from kick.com and web.kick.com. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://stonedloser.com/kick/inspector/ *(confirm your live privacy policy URL in the Developer Dashboard is reachable and states no personal data is collected or transmitted)*

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
kicklens.dev

**Contact Email** [REQUIRED]
*(Already configured in your Chrome Web Store Developer Dashboard under Account)*

**Support URL / Email** [RECOMMENDED]
https://stonedloser.com/kick/inspector/

**Homepage URL** [RECOMMENDED]
https://stonedloser.com/kick/inspector/

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 2.0 | 2026-12-30 | Full redesign for Kick's new layout; restored live chat and event tracking; added live viewer and engagement trend charts, in-chat moderation/activity notifications with duplicate filtering, CSV/JSON exports, and toolbar quick-settings popup. | Draft |
| 1.0.0 | 2026-03-16 | Initial Chrome Web Store release with Live Analytics, Profile, Activity, Chat Log, Raw JSON tabs, and excluded bots settings. | Published |

## Review Notes

### Known Issues / Limitations
- Single-message deletions on Kick do not include an individual moderator username in Kick's public chat events; KickLens displays AI AutoMod (with violated rules) when flagged by Kick or "Moderator" otherwise. Bans, timeouts, and unbans display the issuing moderator's username.
- Words masked with asterisks (`*****`) by Kick's server-side profanity filter arrive already masked; KickLens displays the exact message text broadcast by Kick.

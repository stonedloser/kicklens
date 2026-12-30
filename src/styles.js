(() => {
    'use strict';

    const BADGE_CSS = `
        :host {
            all: initial;
            display: inline-flex;
            align-items: center;
            vertical-align: middle;
            font-family: var(--edge-font-family-regular, "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
        }

        :host([data-kl-anchor="floating"]) {
            position: fixed;
            bottom: 18px;
            left: 18px;
            z-index: 2147483000;
        }

        *, *::before, *::after {
            box-sizing: border-box;
        }

        .kl-badge-btn {
            appearance: none;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            height: 48px;
            padding: 0 14px;
            border-radius: 12px;
            border: 1px solid var(--edge-color-surface-fg-decorative, rgba(255, 255, 255, 0.14));
            background: var(--edge-color-surface-bg-highest, #23272b);
            color: var(--edge-color-surface-fg-default, #ffffff);
            font-family: inherit;
            font-size: 14px;
            font-weight: 700;
            line-height: 1;
            cursor: pointer;
            white-space: nowrap;
            user-select: none;
            transition: background-color 140ms ease, border-color 140ms ease, transform 90ms ease;
        }

        :host([data-kl-anchor="mobile"]) .kl-badge-btn,
        :host([data-kl-anchor="floating"]) .kl-badge-btn {
            height: 38px;
            padding: 0 12px;
            border-radius: 999px;
            font-size: 13px;
            background: var(--edge-color-glass-bg-default, rgba(9, 11, 15, 0.8));
            backdrop-filter: blur(12px);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        }

        .kl-badge-btn:hover {
            background: var(--edge-color-neutral-bg-default, #3a3d43);
            border-color: rgba(83, 252, 24, 0.42);
        }

        .kl-badge-btn:active {
            transform: scale(0.97);
        }

        .kl-badge-btn:focus-visible {
            outline: 2px solid var(--edge-color-brand-bg-default, #53fc18);
            outline-offset: 2px;
        }

        .kl-badge-icon {
            display: inline-flex;
            align-items: center;
            color: var(--edge-color-surface-fg-brand, #53fc18);
        }

        .kl-badge-val {
            font-family: var(--edge-font-family-technical, "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
            font-variant-numeric: tabular-nums;
            font-weight: 700;
            letter-spacing: -0.02em;
        }

        .kl-status-dot {
            width: 7px;
            height: 7px;
            border-radius: 999px;
            background: #757981;
            flex-shrink: 0;
        }

        .kl-status-dot.connected {
            background: var(--edge-color-brand-bg-default, #53fc18);
            box-shadow: 0 0 8px rgba(83, 252, 24, 0.7);
        }

        .kl-status-dot.connecting,
        .kl-status-dot.reconnecting {
            background: #fbbf24;
            animation: kl-pulse 1.2s ease-in-out infinite;
        }

        .kl-status-dot.error {
            background: #f87171;
        }

        @keyframes kl-pulse {
            0%, 100% { opacity: 0.45; }
            50% { opacity: 1; }
        }
    `;

    const MODAL_CSS = `
        :host {
            all: initial;
            font-family: var(--edge-font-family-regular, "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
            color: var(--edge-color-surface-fg-default, #ffffff);
            color-scheme: dark;
        }

        *, *::before, *::after {
            box-sizing: border-box;
        }

        dialog {
            margin: auto;
            padding: 0;
            border: 1px solid var(--edge-color-surface-fg-decorative, rgba(255, 255, 255, 0.14));
            border-radius: 16px;
            width: min(940px, calc(100vw - 28px));
            max-height: min(86vh, 820px);
            background: var(--edge-color-surface-bg-default, #181b1f);
            color: var(--edge-color-surface-fg-default, #ffffff);
            box-shadow: 0 28px 70px rgba(0, 0, 0, 0.75);
            overflow: hidden;
        }

        dialog[open] {
            display: flex;
            flex-direction: column;
            animation: kl-modal-in 160ms ease-out;
        }

        dialog:modal {
            overscroll-behavior: contain;
        }

        dialog::backdrop {
            background: rgba(9, 11, 15, 0.72);
            backdrop-filter: blur(8px);
            overflow: hidden;
            overscroll-behavior: contain;
        }

        @keyframes kl-modal-in {
            from { opacity: 0; transform: translateY(8px) scale(0.99); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Header */
        .kl-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 16px 20px 12px 20px;
            background: var(--edge-color-surface-bg-default, #181b1f);
            flex-shrink: 0;
        }

        .kl-header-left {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
        }

        .kl-brand-mark {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            border-radius: 10px;
            background: rgba(83, 252, 24, 0.14);
            color: var(--edge-color-brand-bg-default, #53fc18);
            border: 1px solid rgba(83, 252, 24, 0.25);
            flex-shrink: 0;
        }

        .kl-title {
            margin: 0;
            font-size: 16px;
            font-weight: 700;
            color: var(--edge-color-surface-fg-default, #ffffff);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .kl-title-slug {
            color: var(--edge-color-surface-fg-brand, #53fc18);
        }

        .kl-header-right {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-shrink: 0;
        }

        .kl-conn-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            height: 28px;
            padding: 0 10px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 600;
            background: var(--edge-color-surface-bg-highest, #23272b);
            border: 1px solid var(--edge-color-surface-fg-decorative, rgba(255, 255, 255, 0.1));
            color: var(--edge-color-surface-fg-subtle, #a9adb5);
        }

        .kl-conn-dot {
            width: 7px;
            height: 7px;
            border-radius: 999px;
            background: #757981;
        }
        .kl-conn-dot.connected { background: #53fc18; box-shadow: 0 0 8px rgba(83, 252, 24, 0.65); }
        .kl-conn-dot.connecting, .kl-conn-dot.reconnecting { background: #fbbf24; }
        .kl-conn-dot.error { background: #f87171; }

        .kl-icon-btn {
            appearance: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 34px;
            height: 34px;
            border-radius: 10px;
            border: none;
            background: transparent;
            color: var(--edge-color-surface-fg-subtle, #a9adb5);
            cursor: pointer;
            transition: background-color 120ms ease, color 120ms ease;
        }
        .kl-icon-btn:hover {
            background: var(--edge-color-surface-bg-highest, #23272b);
            color: var(--edge-color-surface-fg-default, #ffffff);
        }
        .kl-icon-btn:focus-visible {
            outline: 2px solid var(--edge-color-brand-bg-default, #53fc18);
            outline-offset: 2px;
        }

        /* Kick line-style Tabs */
        .kl-tabs {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 0 20px;
            border-bottom: 1px solid var(--edge-color-surface-fg-decorative, rgba(255, 255, 255, 0.1));
            background: var(--edge-color-surface-bg-default, #181b1f);
            overflow-x: auto;
            flex-shrink: 0;
        }

        .kl-tab {
            appearance: none;
            position: relative;
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 12px 14px;
            border: none;
            background: transparent;
            color: var(--edge-color-surface-fg-subtle, #a9adb5);
            font-family: inherit;
            font-size: 13px;
            font-weight: 600;
            white-space: nowrap;
            cursor: pointer;
            transition: color 120ms ease;
        }

        .kl-tab:hover {
            color: var(--edge-color-surface-fg-default, #ffffff);
        }

        .kl-tab.active {
            color: var(--edge-color-surface-fg-brand, #53fc18);
        }

        .kl-tab.active::after {
            content: '';
            position: absolute;
            left: 8px;
            right: 8px;
            bottom: 0;
            height: 2px;
            border-radius: 2px 2px 0 0;
            background: var(--edge-color-surface-fg-brand, #53fc18);
        }

        .kl-tab:focus-visible {
            outline: 2px solid var(--edge-color-brand-bg-default, #53fc18);
            outline-offset: -2px;
            border-radius: 6px;
        }

        /* Body & Scrollbars */
        .kl-body {
            flex: 1;
            overflow-y: auto;
            padding: 18px 20px 22px 20px;
            background: var(--edge-color-surface-bg-lowest, #090b0f);
            --scrollbar-thumb: #3a3d43;
            --scrollbar-track: #090b0f;
            scrollbar-width: thin;
            scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
        }

        .kl-scroll {
            --scrollbar-thumb: #3a3d43;
            --scrollbar-track: #090b0f;
            scrollbar-width: thin;
            scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
        }

        @supports not (scrollbar-color: auto) {
            .kl-body, .kl-scroll { scrollbar-width: auto; }
            .kl-body::-webkit-scrollbar, .kl-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
            .kl-body::-webkit-scrollbar-thumb, .kl-scroll::-webkit-scrollbar-thumb { background: var(--scrollbar-thumb); border-radius: 4px; }
            .kl-body::-webkit-scrollbar-track, .kl-scroll::-webkit-scrollbar-track { background: var(--scrollbar-track); }
        }

        .kl-panel {
            display: none;
            flex-direction: column;
            gap: 14px;
        }

        .kl-panel.active {
            display: flex;
        }

        /* Toolbar rows & action buttons */
        .kl-toolbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
        }

        .kl-toolbar-group {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }

        .kl-btn {
            appearance: none;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            height: 32px;
            padding: 0 11px;
            border-radius: 8px;
            border: 1px solid var(--edge-color-surface-fg-decorative, rgba(255, 255, 255, 0.14));
            background: var(--edge-color-surface-bg-highest, #23272b);
            color: var(--edge-color-surface-fg-default, #ffffff);
            font-family: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 120ms ease, border-color 120ms ease;
        }

        .kl-btn:hover {
            background: var(--edge-color-neutral-bg-default, #3a3d43);
        }

        .kl-btn.primary {
            background: var(--edge-color-brand-bg-default, #53fc18);
            color: var(--edge-color-brand-fg-default, #090b0f);
            border-color: transparent;
        }

        .kl-btn.primary:hover {
            background: #67ff33;
        }

        .kl-btn.active {
            background: rgba(83, 252, 24, 0.16);
            border-color: rgba(83, 252, 24, 0.5);
            color: var(--edge-color-surface-fg-brand, #53fc18);
        }

        .kl-btn.danger:hover {
            border-color: rgba(248, 113, 113, 0.5);
            color: #f87171;
        }

        .kl-btn:focus-visible {
            outline: 2px solid var(--edge-color-brand-bg-default, #53fc18);
            outline-offset: 2px;
        }

        /* Section headers */
        .kl-section-title {
            margin: 4px 0 0 0;
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.07em;
            color: var(--edge-color-surface-fg-subtle, #a9adb5);
        }

        /* Cards & Grids */
        .kl-grid-4 {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 10px;
        }

        .kl-grid-3 {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
        }

        .kl-grid-2 {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
        }

        @media (max-width: 720px) {
            .kl-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .kl-grid-3 { grid-template-columns: 1fr; }
            .kl-grid-2 { grid-template-columns: 1fr; }
        }

        .kl-card {
            position: relative;
            background: var(--edge-color-surface-bg-default, #181b1f);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 12px;
            padding: 13px 14px;
            min-width: 0;
            transition: border-color 140ms ease;
        }

        .kl-card:hover {
            border-color: rgba(255, 255, 255, 0.16);
        }

        .kl-card.accent-green {
            background: linear-gradient(135deg, rgba(83, 252, 24, 0.08), rgba(24, 27, 31, 0.96));
            border-color: rgba(83, 252, 24, 0.25);
        }

        .kl-card.accent-cyan {
            background: linear-gradient(135deg, rgba(56, 189, 248, 0.08), rgba(24, 27, 31, 0.96));
            border-color: rgba(56, 189, 248, 0.25);
        }

        .kl-card-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            margin-bottom: 6px;
        }

        .kl-label {
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--edge-color-surface-fg-subtle, #a9adb5);
        }

        .kl-value {
            font-size: 20px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            color: var(--edge-color-surface-fg-default, #ffffff);
            line-height: 1.2;
            word-break: break-word;
        }

        .kl-value.sm { font-size: 14px; font-weight: 600; }
        .kl-value.mono {
            font-family: var(--edge-font-family-technical, "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
            font-size: 13px;
            color: #d1d6de;
        }
        .kl-value.green { color: #53fc18; }
        .kl-value.cyan { color: #38bdf8; }
        .kl-value.red { color: #f87171; }
        .kl-value.amber { color: #fbbf24; }

        /* Tooltip */
        .kl-help {
            position: relative;
            display: inline-flex;
            color: #757981;
            cursor: help;
            flex-shrink: 0;
        }
        .kl-help:hover, .kl-help:focus-visible {
            color: #d1d6de;
            outline: none;
        }
        .kl-tooltip {
            visibility: hidden;
            opacity: 0;
            position: absolute;
            bottom: calc(100% + 8px);
            right: -6px;
            width: 210px;
            padding: 8px 10px;
            border-radius: 8px;
            background: #23272b;
            border: 1px solid rgba(255, 255, 255, 0.14);
            color: #e0e4eb;
            font-size: 11.5px;
            font-weight: 500;
            line-height: 1.35;
            text-transform: none;
            letter-spacing: normal;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.55);
            pointer-events: none;
            z-index: 20;
            transition: opacity 140ms ease, visibility 140ms ease;
        }
        .kl-help:hover .kl-tooltip,
        .kl-help:focus-visible .kl-tooltip {
            visibility: visible;
            opacity: 1;
        }

        /* Sparklines & Gauge */
        .kl-spark-wrap {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .kl-spark-meta {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 11.5px;
            color: #a9adb5;
            font-variant-numeric: tabular-nums;
        }
        .kl-spark-meta strong { color: #e0e4eb; font-weight: 600; }
        .kl-spark-latest {
            font-family: var(--edge-font-family-technical, "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
            font-weight: 700;
        }
        .kl-spark-svg {
            width: 100%;
            height: 92px;
            display: block;
        }
        .kl-spark-empty {
            height: 108px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            color: #757981;
            border-radius: 8px;
            background: rgba(9, 11, 15, 0.5);
            border: 1px dashed rgba(255, 255, 255, 0.08);
        }

        .kl-gauge-wrap {
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-top: 6px;
        }
        .kl-gauge-svg {
            width: 138px;
            height: 80px;
            overflow: visible;
        }
        .kl-gauge-arc {
            transition: stroke-dashoffset 500ms ease, stroke 300ms ease;
        }
        .kl-gauge-readout {
            margin-top: -28px;
            font-size: 20px;
            font-weight: 800;
            font-variant-numeric: tabular-nums;
        }
        .kl-gauge-scale {
            width: 118px;
            display: flex;
            justify-content: space-between;
            margin-top: 6px;
            font-size: 10px;
            color: #757981;
            font-family: var(--edge-font-family-technical, ui-monospace, monospace);
        }

        /* Lists: Trend & Top Chatters */
        .kl-list {
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-top: 8px;
        }
        .kl-list-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 12.5px;
            font-variant-numeric: tabular-nums;
        }
        .kl-chatter-row {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .kl-chatter-name {
            color: #e0e4eb;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 145px;
        }
        .kl-chatter-bar-track {
            height: 4px;
            border-radius: 999px;
            background: #23272b;
            overflow: hidden;
        }
        .kl-chatter-bar-fill {
            height: 100%;
            border-radius: 999px;
            background: #53fc18;
        }

        /* Profile Tab */
        .kl-profile-hero {
            display: flex;
            align-items: flex-start;
            gap: 14px;
            background: var(--edge-color-surface-bg-default, #181b1f);
            border: 1px solid rgba(255, 255, 255, 0.09);
            border-radius: 14px;
            padding: 16px;
        }
        .kl-avatar {
            width: 64px;
            height: 64px;
            border-radius: 999px;
            object-fit: cover;
            background: #23272b;
            border: 2px solid rgba(83, 252, 24, 0.35);
            flex-shrink: 0;
        }
        .kl-avatar-fallback {
            width: 64px;
            height: 64px;
            border-radius: 999px;
            background: #23272b;
            border: 2px solid rgba(255, 255, 255, 0.12);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 22px;
            color: #53fc18;
            flex-shrink: 0;
        }
        .kl-profile-name-row {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            margin-bottom: 4px;
        }
        .kl-profile-name {
            margin: 0;
            font-size: 20px;
            font-weight: 800;
            color: #fff;
        }
        .kl-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            height: 20px;
            padding: 0 7px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        .kl-pill.green { background: rgba(83, 252, 24, 0.16); color: #53fc18; border: 1px solid rgba(83, 252, 24, 0.3); }
        .kl-pill.cyan { background: rgba(56, 189, 248, 0.16); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3); }
        .kl-pill.neutral { background: #23272b; color: #c3c8d0; border: 1px solid rgba(255, 255, 255, 0.1); }
        .kl-pill.red { background: rgba(248, 113, 113, 0.16); color: #f87171; border: 1px solid rgba(248, 113, 113, 0.3); }

        .kl-bio {
            margin: 0;
            font-size: 13px;
            color: #a9adb5;
            line-height: 1.45;
            word-break: break-word;
        }

        .kl-socials {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 10px;
        }
        .kl-social-link {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            height: 26px;
            padding: 0 9px;
            border-radius: 8px;
            background: #23272b;
            border: 1px solid rgba(255, 255, 255, 0.08);
            color: #e0e4eb;
            font-size: 11.5px;
            font-weight: 600;
            text-decoration: none;
            transition: background-color 120ms ease, border-color 120ms ease;
        }
        .kl-social-link:hover {
            background: #2e3237;
            border-color: rgba(83, 252, 24, 0.4);
            color: #53fc18;
        }

        .kl-bool-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }

        .kl-rules-details {
            background: var(--edge-color-surface-bg-default, #181b1f);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 12px;
            padding: 10px 14px;
        }
        .kl-rules-details summary {
            cursor: pointer;
            font-size: 12.5px;
            font-weight: 600;
            color: #e0e4eb;
        }
        .kl-rules-text {
            margin: 10px 0 0 0;
            font-size: 12.5px;
            line-height: 1.5;
            color: #a9adb5;
            white-space: pre-wrap;
            word-break: break-word;
        }

        /* Inputs & Filter Chips */
        .kl-input {
            width: 100%;
            height: 36px;
            padding: 0 12px;
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.12);
            background: #090b0f;
            color: #ffffff;
            font-family: inherit;
            font-size: 13px;
            outline: none;
            transition: border-color 120ms ease;
        }
        .kl-input:focus {
            border-color: var(--edge-color-brand-bg-default, #53fc18);
        }
        .kl-input::placeholder {
            color: #757981;
        }

        .kl-chip {
            appearance: none;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            height: 28px;
            padding: 0 10px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            background: #23272b;
            color: #a9adb5;
            font-family: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 120ms ease;
        }
        .kl-chip:hover {
            color: #fff;
            background: #2e3237;
        }
        .kl-chip.active {
            background: rgba(83, 252, 24, 0.16);
            border-color: rgba(83, 252, 24, 0.55);
            color: #53fc18;
        }

        .kl-filter-card {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            border-radius: 12px;
            background: #181b1f;
            border: 1px solid rgba(255, 255, 255, 0.08);
        }

        /* Notice Banner */
        .kl-notice {
            display: flex;
            align-items: flex-start;
            gap: 8px;
            padding: 10px 12px;
            border-radius: 10px;
            background: rgba(56, 189, 248, 0.08);
            border: 1px solid rgba(56, 189, 248, 0.22);
            color: #c3c8d0;
            font-size: 12.5px;
            line-height: 1.45;
        }
        .kl-notice svg { color: #38bdf8; flex-shrink: 0; margin-top: 2px; }

        /* Activity Feed */
        .kl-activity-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .kl-activity-item {
            display: flex;
            gap: 12px;
            padding: 11px 13px;
            border-radius: 10px;
            background: #181b1f;
            border: 1px solid rgba(255, 255, 255, 0.07);
            border-left-width: 3px;
        }
        .kl-activity-time {
            font-family: var(--edge-font-family-technical, ui-monospace, monospace);
            font-size: 11px;
            color: #8e939a;
            white-space: nowrap;
            margin-top: 1px;
        }
        .kl-activity-body {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .kl-activity-text {
            font-size: 13px;
            font-weight: 500;
            color: #f4f5f6;
            word-break: break-word;
        }
        .kl-activity-quote {
            font-size: 12.5px;
            font-style: italic;
            color: #d1d6de;
            padding: 6px 10px;
            border-radius: 6px;
            background: rgba(9, 11, 15, 0.65);
            border-left: 2px solid #fbbf24;
            word-break: break-word;
        }
        .kl-reason-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
        }
        .kl-reason-tag {
            font-size: 10.5px;
            font-weight: 600;
            padding: 2px 6px;
            border-radius: 5px;
            background: rgba(251, 191, 36, 0.14);
            color: #fbbf24;
        }

        /* Chat Log */
        .kl-chat-box {
            height: 410px;
            overflow-y: auto;
            padding: 10px 12px;
            border-radius: 12px;
            background: #111418;
            border: 1px solid rgba(255, 255, 255, 0.08);
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .kl-chat-row {
            font-size: 13px;
            line-height: 24px;
            padding: 4px 2px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.04);
            word-break: break-word;
        }
        .kl-chat-ts {
            font-family: var(--edge-font-family-technical, ui-monospace, monospace);
            font-size: 11px;
            color: #757981;
            margin-right: 6px;
        }
        .kl-role-badge {
            display: inline-block;
            font-size: 9.5px;
            font-weight: 800;
            line-height: 1;
            padding: 3px 5px;
            border-radius: 4px;
            margin-right: 4px;
            vertical-align: middle;
        }
        .kl-role-badge.mod { background: #ef4444; color: #fff; }
        .kl-role-badge.sub { background: #53fc18; color: #090b0f; }
        .kl-role-badge.bot { background: #8b5cf6; color: #fff; }
        .kl-emote {
            height: 22px;
            vertical-align: text-bottom;
            margin: 0 2px;
            display: inline-block;
        }

        /* Raw JSON */
        .kl-raw-box {
            max-height: 430px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .kl-raw-item {
            background: #181b1f;
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 10px;
            padding: 11px 13px;
        }
        .kl-raw-head {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            margin-bottom: 6px;
            font-size: 11px;
            font-family: var(--edge-font-family-technical, ui-monospace, monospace);
        }
        .kl-raw-event { color: #53fc18; font-weight: 700; word-break: break-all; }
        .kl-raw-ts { color: #8e939a; white-space: nowrap; }
        .kl-raw-pre {
            margin: 0;
            font-family: var(--edge-font-family-technical, "JetBrains Mono", ui-monospace, monospace);
            font-size: 11.5px;
            line-height: 1.45;
            color: #c3c8d0;
            white-space: pre-wrap;
            word-break: break-word;
        }

        .kl-empty {
            text-align: center;
            padding: 36px 16px;
            color: #8e939a;
            font-size: 13px;
        }

        .kl-count-note {
            font-size: 11.5px;
            color: #8e939a;
            font-variant-numeric: tabular-nums;
        }

        .kl-toast {
            position: fixed;
            bottom: 24px;
            left: 50%;
            transform: translateX(-50%);
            padding: 8px 14px;
            border-radius: 10px;
            background: #23272b;
            border: 1px solid rgba(83, 252, 24, 0.45);
            color: #fff;
            font-size: 12.5px;
            font-weight: 600;
            box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
            z-index: 50;
            opacity: 0;
            pointer-events: none;
            transition: opacity 150ms ease;
        }
        .kl-toast.show { opacity: 1; }
    `;

    const CHAT_NOTIFS_CSS = `
        :host {
            all: initial;
            position: absolute;
            left: 10px;
            right: 10px;
            bottom: 136px;
            z-index: 45;
            display: flex;
            flex-direction: column;
            gap: 8px;
            pointer-events: none;
            font-family: var(--edge-font-family-regular, "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
            color: var(--edge-color-surface-fg-default, #ffffff);
        }

        *, *::before, *::after {
            box-sizing: border-box;
        }

        .kl-cn-card {
            pointer-events: auto;
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding: 10px 11px;
            border-radius: 10px;
            background: rgba(15, 18, 22, 0.92);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-left-width: 3px;
            box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55);
            cursor: pointer;
            animation: kl-cn-in 180ms ease-out;
            transition: opacity 180ms ease, transform 180ms ease, border-color 140ms ease;
        }

        .kl-cn-card:hover {
            background: rgba(24, 27, 31, 0.96);
            border-color: rgba(255, 255, 255, 0.22);
        }

        .kl-cn-card.leaving {
            opacity: 0;
            transform: translateY(6px) scale(0.98);
        }

        @keyframes kl-cn-in {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .kl-cn-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
        }

        .kl-cn-meta {
            display: flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
            flex-wrap: wrap;
        }

        .kl-cn-pill {
            display: inline-flex;
            align-items: center;
            height: 17px;
            padding: 0 6px;
            border-radius: 999px;
            font-size: 9.5px;
            font-weight: 800;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            background: rgba(255, 255, 255, 0.1);
            color: #e0e4eb;
        }

        .kl-cn-pill.mod {
            background: rgba(251, 191, 36, 0.18);
            color: #fbbf24;
        }

        .kl-cn-pill.ai {
            background: rgba(56, 189, 248, 0.18);
            color: #38bdf8;
        }

        .kl-cn-pill.ban {
            background: rgba(248, 113, 113, 0.2);
            color: #f87171;
        }

        .kl-cn-pill.subs {
            background: rgba(83, 252, 24, 0.18);
            color: #53fc18;
        }

        .kl-cn-pill.channel {
            background: rgba(167, 139, 250, 0.2);
            color: #c4b5fd;
        }

        .kl-cn-time {
            font-family: var(--edge-font-family-technical, "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
            font-size: 10px;
            color: #8e939a;
            white-space: nowrap;
        }

        .kl-cn-close {
            appearance: none;
            width: 20px;
            height: 20px;
            border: none;
            border-radius: 6px;
            background: transparent;
            color: #8e939a;
            font-size: 15px;
            line-height: 1;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            transition: background-color 120ms ease, color 120ms ease;
        }

        .kl-cn-close:hover {
            background: rgba(255, 255, 255, 0.12);
            color: #ffffff;
        }

        .kl-cn-text {
            font-size: 12px;
            font-weight: 600;
            line-height: 1.35;
            color: #f4f5f6;
            word-break: break-word;
        }

        .kl-cn-reasons {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
        }

        .kl-cn-reason {
            font-size: 10px;
            font-weight: 600;
            padding: 1px 6px;
            border-radius: 4px;
            background: rgba(251, 191, 36, 0.14);
            color: #fbbf24;
        }

        .kl-cn-quote {
            font-size: 11.5px;
            font-style: italic;
            line-height: 1.35;
            color: #d1d6de;
            padding: 5px 8px;
            border-radius: 6px;
            background: rgba(9, 11, 15, 0.72);
            border-left: 2px solid #fbbf24;
            word-break: break-word;
        }

        .kl-emote {
            height: 20px;
            vertical-align: text-bottom;
            margin: 0 2px;
            display: inline-block;
        }
    `;

    const styles = { BADGE_CSS, MODAL_CSS, CHAT_NOTIFS_CSS };

    if (typeof window !== 'undefined' && window.KickLens) {
        window.KickLens.styles = styles;
    }
    if (typeof globalThis !== 'undefined' && globalThis.KickLens) {
        globalThis.KickLens.styles = styles;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = styles;
    }
})();

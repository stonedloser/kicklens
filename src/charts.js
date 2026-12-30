(() => {
    'use strict';

    function buildSmoothPath(coords) {
        if (coords.length === 0) return '';
        if (coords.length === 1) return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
        let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
        for (let i = 0; i < coords.length - 1; i++) {
            const p0 = coords[Math.max(i - 1, 0)];
            const p1 = coords[i];
            const p2 = coords[i + 1];
            const p3 = coords[Math.min(i + 2, coords.length - 1)];
            const cp1x = p1.x + (p2.x - p0.x) / 6;
            const cp1y = p1.y + (p2.y - p0.y) / 6;
            const cp2x = p2.x - (p3.x - p1.x) / 6;
            const cp2y = p2.y - (p3.y - p1.y) / 6;
            d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
        }
        return d;
    }

    function escapeText(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderSparklineSvg(points, options = {}) {
        const {
            color = '#53fc18',
            fillId = 'kl-spark-grad',
            unit = '',
            label = 'Trend',
            emptyText = 'Collecting live samples...',
            formatValue = (v) => `${v}${unit}`
        } = options;

        const width = 320;
        const height = 96;
        const padTop = 12;
        const padBottom = 20;
        const padX = 6;
        const plotW = width - padX * 2;
        const plotH = height - padTop - padBottom;

        if (!Array.isArray(points) || points.length === 0) {
            return `
                <div class="kl-spark-empty" role="img" aria-label="${escapeText(label)}: no data yet">
                    <span>${escapeText(emptyText)}</span>
                </div>
            `;
        }

        const values = points.map((p) => Number(p.value) || 0);
        let minVal = Math.min(...values);
        let maxVal = Math.max(...values);

        if (minVal === maxVal) {
            const pad = minVal === 0 ? 1 : Math.max(minVal * 0.15, 0.5);
            minVal = Math.max(0, minVal - pad);
            maxVal = maxVal + pad;
        } else {
            const spread = maxVal - minVal;
            minVal = Math.max(0, minVal - spread * 0.12);
            maxVal = maxVal + spread * 0.12;
        }

        const range = Math.max(maxVal - minVal, 0.001);
        const coords = points.map((p, idx) => {
            const ratioX = points.length === 1 ? 0.5 : idx / (points.length - 1);
            const ratioY = (Number(p.value) - minVal) / range;
            return {
                x: padX + ratioX * plotW,
                y: padTop + (1 - Math.min(Math.max(ratioY, 0), 1)) * plotH,
                raw: Number(p.value) || 0,
                time: p.time || ''
            };
        });

        const linePath = coords.length === 1
            ? `M ${padX} ${coords[0].y.toFixed(2)} L ${width - padX} ${coords[0].y.toFixed(2)}`
            : buildSmoothPath(coords);

        const last = coords[coords.length - 1];
        const first = coords[0];
        const areaPath = coords.length === 1
            ? `${linePath} L ${width - padX} ${(padTop + plotH).toFixed(2)} L ${padX} ${(padTop + plotH).toFixed(2)} Z`
            : `${linePath} L ${last.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} L ${first.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`;

        const rawMin = Math.min(...values);
        const rawMax = Math.max(...values);
        const latestVal = values[values.length - 1];
        const midY = (padTop + plotH / 2).toFixed(2);
        const bottomY = (padTop + plotH).toFixed(2);
        const startLabel = first.time || '';
        const endLabel = last.time || 'Now';

        return `
            <div class="kl-spark-wrap">
                <div class="kl-spark-meta">
                    <span class="kl-spark-minmax">Min <strong>${escapeText(formatValue(rawMin))}</strong> · Max <strong>${escapeText(formatValue(rawMax))}</strong></span>
                    <span class="kl-spark-latest" style="color:${escapeText(color)};">${escapeText(formatValue(latestVal))}</span>
                </div>
                <svg class="kl-spark-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${escapeText(label)} sparkline from ${escapeText(formatValue(rawMin))} to ${escapeText(formatValue(rawMax))}, latest ${escapeText(formatValue(latestVal))}">
                    <defs>
                        <linearGradient id="${escapeText(fillId)}" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="${escapeText(color)}" stop-opacity="0.28"></stop>
                            <stop offset="100%" stop-color="${escapeText(color)}" stop-opacity="0"></stop>
                        </linearGradient>
                    </defs>
                    <line x1="${padX}" y1="${padTop}" x2="${width - padX}" y2="${padTop}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4" stroke-width="1"></line>
                    <line x1="${padX}" y1="${midY}" x2="${width - padX}" y2="${midY}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4" stroke-width="1"></line>
                    <line x1="${padX}" y1="${bottomY}" x2="${width - padX}" y2="${bottomY}" stroke="rgba(255,255,255,0.1)" stroke-width="1"></line>
                    <path d="${areaPath}" fill="url(#${escapeText(fillId)})"></path>
                    <path d="${linePath}" fill="none" stroke="${escapeText(color)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>
                    <circle cx="${last.x.toFixed(2)}" cy="${last.y.toFixed(2)}" r="5" fill="${escapeText(color)}" fill-opacity="0.25"></circle>
                    <circle cx="${last.x.toFixed(2)}" cy="${last.y.toFixed(2)}" r="2.75" fill="${escapeText(color)}"></circle>
                    <text x="${padX}" y="${height - 4}" fill="#8e939a" font-size="9.5" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${escapeText(startLabel)}</text>
                    <text x="${width - padX}" y="${height - 4}" fill="#8e939a" font-size="9.5" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${escapeText(endLabel)}</text>
                </svg>
            </div>
        `;
    }

    function renderSpeedometerSvg(engPct, color = '#38bdf8') {
        const pct = Math.max(0, Number(engPct) || 0);
        const gaugeFill = Math.min(pct / 40, 1);
        const dashArray = 125.66;
        const dashOffset = dashArray - dashArray * gaugeFill;

        return `
            <div class="kl-gauge-wrap">
                <svg viewBox="0 0 100 58" class="kl-gauge-svg" role="img" aria-label="Engagement gauge ${pct.toFixed(1)} percent">
                    <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#2e3237" stroke-width="10" stroke-linecap="round"></path>
                    <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="${escapeText(color)}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset.toFixed(2)}" class="kl-gauge-arc"></path>
                </svg>
                <div class="kl-gauge-readout" style="color:${escapeText(color)};">${pct.toFixed(1)}%</div>
                <div class="kl-gauge-scale">
                    <span>0%</span>
                    <span>40%+</span>
                </div>
            </div>
        `;
    }

    const charts = {
        renderSparklineSvg,
        renderSpeedometerSvg
    };

    if (typeof window !== 'undefined' && window.KickLens) {
        window.KickLens.charts = charts;
    }
    if (typeof globalThis !== 'undefined' && globalThis.KickLens) {
        globalThis.KickLens.charts = charts;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = charts;
    }
})();

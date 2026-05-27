import { LightningElement, api } from 'lwc';

const PAD          = { top: 16, right: 16, bottom: 30, left: 44 };
const COLOR_GOOD   = 'rgba(21,137,87,0.82)';
const COLOR_WARN   = 'rgba(255,140,0,0.82)';
const COLOR_FUTURE = 'rgba(200,200,200,0.30)';
const COLOR_TARGET = '#032d60';
const COLOR_TREND  = 'rgba(194,57,52,0.85)';

export default class AntechResetContractChart extends LightningElement {

    _resetData = null;
    _barRects  = [];

    @api
    get resetData() { return this._resetData; }
    set resetData(v) {
        this._resetData = v;
        this._barRects  = [];
        if (v) {
            Promise.resolve().then(() => this._draw());
        }
    }

    get hasData()        { return !!this._resetData; }
    get ratioLabel()     { return this._resetData ? `${this._resetData.istRatio}%` : ''; }
    get istFormatted()   { return this._resetData ? this._resetData.istYTD.toLocaleString() : ''; }
    get sollFormatted()  { return this._resetData ? this._resetData.soll.toLocaleString() : ''; }

    get annualisedLabel() {
        if (!this._resetData) return '';
        const m = new Date().getMonth() + 1;
        const pct = Math.round((this._resetData.istRatio / m) * 12);
        const arrow = pct >= 105 ? '↑' : pct >= 90 ? '≈' : '↓';
        return `${arrow} ${pct}%`;
    }

    get annualisedDesc() {
        if (!this._resetData) return '';
        const m = new Date().getMonth() + 1;
        const pct = Math.round((this._resetData.istRatio / m) * 12);
        if (pct >= 105) return 'Above annual target';
        if (pct >= 90)  return 'On annual target';
        return 'Below annual target';
    }

    get ratioClass() {
        if (!this._resetData) return 'ratio-value';
        const r = this._resetData.istRatio;
        if (r >= 90) return 'ratio-value ratio-value_good';
        if (r >= 70) return 'ratio-value ratio-value_warn';
        return 'ratio-value ratio-value_alert';
    }

    renderedCallback() {
        this._draw();
    }

    _draw() {
        if (!this._resetData) return;
        const canvas = this.template.querySelector('canvas.reset-canvas');
        if (!canvas) return;

        const dpr = window.devicePixelRatio || 1;
        const W   = canvas.offsetWidth  || 400;
        const H   = canvas.offsetHeight || 190;
        canvas.width  = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        const { soll, monthly, monthLabels } = this._resetData;
        const monthlyTarget = soll / 12;
        const actuals       = monthly.filter(v => v !== null);
        const maxVal        = Math.max(monthlyTarget * 1.35, ...(actuals.length ? actuals : [0])) * 1.12;

        const chartW = W - PAD.left - PAD.right;
        const chartH = H - PAD.top  - PAD.bottom;
        const n      = monthLabels.length;
        const slot   = chartW / n;
        const barW   = slot * 0.55;

        const toX = i => PAD.left + i * slot + slot / 2;
        const toY = v => PAD.top  + chartH - (v / maxVal) * chartH;

        ctx.clearRect(0, 0, W, H);

        ctx.font      = '10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9e9e9e';
        const ticks = 4;
        for (let t = 0; t <= ticks; t++) {
            const val = (maxVal / ticks) * t;
            const y   = toY(val);
            ctx.strokeStyle = '#eeeeee'; ctx.lineWidth = 0.75;
            ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(W - PAD.right, y); ctx.stroke();
            ctx.fillText(Math.round(val), PAD.left - 5, y + 3.5);
        }

        this._barRects = [];
        monthly.forEach((val, i) => {
            const isActual = val !== null;
            const v  = isActual ? val : 0;
            const h  = isActual ? Math.max(2, (v / maxVal) * chartH) : 3;
            const y  = isActual ? toY(v) : PAD.top + chartH - 3;
            const x  = toX(i) - barW / 2;

            ctx.fillStyle = !isActual ? COLOR_FUTURE :
                v >= monthlyTarget ? COLOR_GOOD : COLOR_WARN;

            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, barW, h, [2, 2, 0, 0]);
            else                ctx.rect(x, y, barW, h);
            ctx.fill();

            this._barRects.push({ x, y, w: barW, h, label: monthLabels[i], val, isActual });
        });

        const targetY = toY(monthlyTarget);
        ctx.strokeStyle = COLOR_TARGET; ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 3]);
        ctx.beginPath(); ctx.moveTo(PAD.left, targetY); ctx.lineTo(W - PAD.right, targetY); ctx.stroke();
        ctx.setLineDash([]);

        if (actuals.length >= 2) {
            const xs    = actuals.map((_, i) => i);
            const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
            const meanY = actuals.reduce((a, b) => a + b, 0) / actuals.length;
            const num   = xs.reduce((s, x, i) => s + (x - meanX) * (actuals[i] - meanY), 0);
            const den   = xs.reduce((s, x)    => s + (x - meanX) ** 2, 0);
            const slope = den !== 0 ? num / den : 0;
            const int_  = meanY - slope * meanX;
            const trend = i => Math.max(0, slope * i + int_);

            ctx.strokeStyle = COLOR_TREND; ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(toX(0), toY(trend(0)));
            for (let i = 1; i < n; i++) ctx.lineTo(toX(i), toY(trend(i)));
            ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.fillStyle = '#706e6b'; ctx.textAlign = 'center';
        ctx.font      = '9.5px system-ui, sans-serif';
        monthLabels.forEach((lbl, i) => ctx.fillText(lbl, toX(i), H - PAD.bottom + 14));

        ctx.strokeStyle = '#dddbda'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD.left, PAD.top + chartH);
        ctx.lineTo(W - PAD.right, PAD.top + chartH);
        ctx.stroke();
    }

    _buildTooltipContent(bar) {
        const { soll } = this._resetData;
        const monthlyTarget = Math.round(soll / 12);
        const tooltip = this.template.querySelector('.chart-tooltip');
        if (!tooltip) return;

        while (tooltip.firstChild) tooltip.removeChild(tooltip.firstChild);

        const title = document.createElement('strong');
        title.textContent = bar.label;
        tooltip.appendChild(title);
        tooltip.appendChild(document.createElement('br'));

        const valLine = document.createElement('span');
        valLine.textContent = bar.isActual
            ? `${bar.val.toLocaleString()} samples`
            : 'No data yet';
        tooltip.appendChild(valLine);
        tooltip.appendChild(document.createElement('br'));

        const tgtLine = document.createElement('span');
        tgtLine.className = 'tt-sub';
        tgtLine.textContent = `Target: ${monthlyTarget.toLocaleString()} samples/mo`;
        tooltip.appendChild(tgtLine);

        if (bar.isActual) {
            tooltip.appendChild(document.createElement('br'));
            const diff     = bar.val - monthlyTarget;
            const diffLine = document.createElement('span');
            diffLine.className = diff >= 0 ? 'tt-diff tt-good' : 'tt-diff tt-warn';
            diffLine.textContent = diff >= 0
                ? `+${diff.toLocaleString()} above target`
                : `${diff.toLocaleString()} below target`;
            tooltip.appendChild(diffLine);
        }
    }

    handleMouseMove(evt) {
        const canvas  = this.template.querySelector('canvas.reset-canvas');
        const tooltip = this.template.querySelector('.chart-tooltip');
        if (!canvas || !tooltip || !this._barRects.length) return;

        const rect   = canvas.getBoundingClientRect();
        const scaleX = canvas.offsetWidth / rect.width;
        const mx     = (evt.clientX - rect.left) * scaleX;

        let found = null;
        for (const bar of this._barRects) {
            if (mx >= bar.x - 4 && mx <= bar.x + bar.w + 4) { found = bar; break; }
        }

        if (found) {
            this._buildTooltipContent(found);
            const tipX = found.x + found.w / 2;
            const tipY = found.isActual
                ? found.y
                : canvas.offsetHeight * 0.5;

            tooltip.style.left      = `${tipX}px`;
            tooltip.style.top       = `${tipY - 8}px`;
            tooltip.style.display   = 'block';
            tooltip.style.transform = tipX > canvas.offsetWidth * 0.65
                ? 'translate(-100%, -100%)'
                : 'translate(-50%, -100%)';
        } else {
            tooltip.style.display = 'none';
        }
    }

    handleMouseLeave() {
        const tooltip = this.template.querySelector('.chart-tooltip');
        if (tooltip) tooltip.style.display = 'none';
    }
}

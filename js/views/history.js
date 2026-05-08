import { state } from '../state.js';
import { getDays, getDay } from '../storage.js';
import { tdee } from '../calorie-math.js';

const fmt = (n) => Math.round(n).toLocaleString();

export function render(root) {
    if (!state.profile) {
        root.innerHTML = `<div class="empty">Set up your profile to see history.</div>`;
        return;
    }

    const goal = tdee(state.profile);
    const days = getDays().slice().sort();
    if (!days.length) {
        root.innerHTML = `
          <div class="stack-lg">
            <h1>History</h1>
            <div class="empty">No days logged yet. Once you log food or exercise it'll show up here.</div>
          </div>`;
        return;
    }

    // Build per-day net (eaten − exercise − full-day TDEE for past days, partial for today).
    const today = state.today;
    const rows = days.map((d) => {
        const log = getDay(d);
        const eaten = log.food.reduce((s, f) => s + Number(f.calories || 0), 0);
        const exBurn = log.exercise.reduce((s, e) => s + Number(e.calories || 0), 0);
        const baseline = (d === today)
            ? (new Date().getHours() * 60 + new Date().getMinutes()) * (goal / 1440)
            : goal;
        const net = eaten - (baseline + exBurn);
        return { date: d, eaten, exBurn, baseline, net, isToday: d === today };
    }).reverse();

    const sparkData = rows.slice(0, 14).reverse().map((r) => r.net);
    const spark = makeSpark(sparkData);

    root.innerHTML = `
      <div class="stack-lg">
        <h1>History</h1>
        <div class="card stack">
          <div class="row"><h3>Last ${sparkData.length} days · net</h3></div>
          ${spark}
          <small class="muted">Bars below the line = deficit (good for weight loss). Above = surplus.</small>
        </div>
        <div class="list">
          ${rows.map((r) => row(r)).join('')}
        </div>
      </div>
    `;
}

function row(r) {
    const surplus = r.net > 0;
    const sign = surplus ? '+' : '−';
    const cls = surplus ? 'surplus' : 'burn';
    return `
      <div class="list-item">
        <div style="flex:1">
          <div style="font-weight:600">${formatDate(r.date)}${r.isToday ? ' · Today' : ''}</div>
          <div class="meta">Ate ${Math.round(r.eaten).toLocaleString()} · Burned ${Math.round(r.baseline + r.exBurn).toLocaleString()}</div>
        </div>
        <div class="cal-pill ${cls === 'burn' ? 'burn' : ''}" style="${surplus ? 'background:rgba(255,149,0,0.15);color:#ff9500' : ''}">${sign}${Math.round(Math.abs(r.net)).toLocaleString()}</div>
      </div>`;
}

function formatDate(d) {
    const [y,m,day] = d.split('-').map(Number);
    const date = new Date(y, m-1, day);
    return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function makeSpark(values) {
    if (!values.length) return '';
    const w = 600, h = 60, pad = 4;
    const max = Math.max(...values.map(Math.abs), 1);
    const step = (w - pad * 2) / Math.max(values.length, 1);
    const mid = h / 2;
    const bars = values.map((v, i) => {
        const x = pad + i * step;
        const barH = (Math.abs(v) / max) * (mid - 2);
        const y = v > 0 ? mid - barH : mid;
        const color = v > 0 ? '#ff9500' : '#34c759';
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, step - 3).toFixed(1)}" height="${barH.toFixed(1)}" fill="${color}" rx="2"/>`;
    }).join('');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
              <line x1="0" y1="${mid}" x2="${w}" y2="${mid}" stroke="rgba(120,120,128,0.3)" stroke-dasharray="3 3"/>
              ${bars}
            </svg>`;
}

import { state, deleteFood, deleteExercise } from '../state.js';
import { snapshot } from '../calorie-math.js';

const fmt = (n) => Math.round(n).toLocaleString();
const time = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export function render(root, navigate) {
    if (!state.profile) {
        root.innerHTML = `
          <div class="stack-lg">
            <h1>Welcome</h1>
            <p class="muted">Set your profile so we can calculate your daily expenditure.</p>
            <button class="btn" id="go-profile">Set Up Profile</button>
          </div>`;
        root.querySelector('#go-profile').addEventListener('click', () => navigate('profile'));
        return;
    }

    const snap = snapshot(state.profile, state.log);
    const surplus = snap.net > 0;
    const goalRing = Math.max(snap.goal, 1);
    // Two arcs: eaten (orange) and burned (green) shown as proportion of TDEE.
    // For the headline ring we show progress = burned/goal so it fills as the day advances.
    const C = 2 * Math.PI * 100; // r=100
    const burnedFrac = Math.min(snap.burned / goalRing, 1);
    const eatenFrac = Math.min(snap.eaten / goalRing, 1);

    const headerLabel = surplus ? 'Surplus' : 'Deficit';
    const headerCls = surplus ? 'surplus' : 'deficit';
    const sign = surplus ? '+' : '−';
    const headerVal = `${sign}${fmt(Math.abs(snap.net))}`;

    root.innerHTML = `
      <div class="ring-wrap">
        <svg viewBox="0 0 240 240" aria-label="Calories ring">
          <circle class="ring-bg" cx="120" cy="120" r="100" fill="none" stroke-width="18"/>
          <circle class="ring-fg" cx="120" cy="120" r="100" fill="none" stroke-width="18"
                  stroke-linecap="round"
                  stroke-dasharray="${C}"
                  stroke-dashoffset="${C * (1 - burnedFrac)}"
                  transform="rotate(-90 120 120)"/>
          <circle cx="120" cy="120" r="80" fill="none" stroke="rgba(255,149,0,0.18)" stroke-width="10"/>
          <circle cx="120" cy="120" r="80" fill="none" stroke="#ff9500" stroke-width="10"
                  stroke-linecap="round"
                  stroke-dasharray="${2 * Math.PI * 80}"
                  stroke-dashoffset="${2 * Math.PI * 80 * (1 - eatenFrac)}"
                  transform="rotate(-90 120 120)"/>
        </svg>
        <div class="ring-center">
          <div class="big ${headerCls}">${headerVal}</div>
          <div class="label-small">cal ${headerLabel}</div>
        </div>
        <div class="ring-spacer"></div>
      </div>

      <div class="stat-grid stack">
        <div class="stat-tile"><div class="k">Eaten</div><div class="v" style="color:#ff9500">${fmt(snap.eaten)}</div></div>
        <div class="stat-tile"><div class="k">Burned</div><div class="v" style="color:#34c759">${fmt(snap.burned)}</div></div>
        <div class="stat-tile"><div class="k">Baseline so far</div><div class="v">${fmt(snap.baseline)}</div></div>
        <div class="stat-tile"><div class="k">Daily TDEE</div><div class="v">${fmt(snap.goal)}</div></div>
      </div>

      <div class="stack">
        <h3>Today's food</h3>
        ${listFood(state.log.food)}
        <button class="btn secondary" id="add-food">Log Food</button>
      </div>

      <div class="stack">
        <h3>Today's activity</h3>
        ${listExercise(state.log.exercise)}
        <button class="btn secondary" id="add-exercise">Log Exercise</button>
      </div>
    `;

    root.querySelector('#add-food').addEventListener('click', () => navigate('food'));
    root.querySelector('#add-exercise').addEventListener('click', () => navigate('exercise'));

    root.querySelectorAll('[data-del-food]').forEach((b) => {
        b.addEventListener('click', () => { if (confirm('Delete this entry?')) deleteFood(b.dataset.delFood); });
    });
    root.querySelectorAll('[data-del-ex]').forEach((b) => {
        b.addEventListener('click', () => { if (confirm('Delete this entry?')) deleteExercise(b.dataset.delEx); });
    });
}

function listFood(items) {
    if (!items.length) return `<div class="empty">No food logged yet.</div>`;
    return `<div class="list">` + [...items].sort((a,b)=>b.ts-a.ts).map((f) => `
      <div class="list-item">
        ${f.photo ? `<img class="thumb" src="${f.photo}" alt="">` : ''}
        <div style="flex:1;min-width:0">
          <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(f.name)}</div>
          <div class="meta">${time(f.ts)} · ${f.source === 'ai' ? 'AI' : 'Manual'}</div>
        </div>
        <div class="cal-pill">+${Math.round(f.calories)}</div>
        <button class="btn ghost" data-del-food="${f.id}" aria-label="Delete">✕</button>
      </div>
    `).join('') + `</div>`;
}

function listExercise(items) {
    if (!items.length) return `<div class="empty">No activity logged yet.</div>`;
    return `<div class="list">` + [...items].sort((a,b)=>b.ts-a.ts).map((e) => `
      <div class="list-item">
        <div style="flex:1;min-width:0">
          <div style="font-weight:600">${escapeHtml(e.name)}</div>
          <div class="meta">${time(e.ts)} · ${e.durationMin} min${e.met ? ` · MET ${e.met}` : ''}</div>
        </div>
        <div class="cal-pill burn">−${Math.round(e.calories)}</div>
        <button class="btn ghost" data-del-ex="${e.id}" aria-label="Delete">✕</button>
      </div>
    `).join('') + `</div>`;
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

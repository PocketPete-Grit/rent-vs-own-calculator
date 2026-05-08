import { state, subscribe, refreshToday, tick } from './state.js';
import * as today from './views/today.js';
import * as food from './views/log-food.js';
import * as exercise from './views/log-exercise.js';
import * as history from './views/history.js';
import * as profile from './views/profile.js';

const VIEWS = { today, food, exercise, history, profile };
const root = document.getElementById('view-root');
const tabBar = document.getElementById('tab-bar');

let current = 'today';
const PERSIST_VIEW = 'lastView';

function navigate(view) {
    if (!VIEWS[view]) return;
    current = view;
    localStorage.setItem(PERSIST_VIEW, view);
    tabBar.querySelectorAll('.tab').forEach((t) => {
        t.setAttribute('aria-selected', t.dataset.view === view ? 'true' : 'false');
    });
    paint();
    window.scrollTo({ top: 0 });
}

function paint() {
    const view = VIEWS[current];
    view.render(root, navigate, toast);
}

tabBar.querySelectorAll('.tab').forEach((t) => {
    t.addEventListener('click', () => navigate(t.dataset.view));
});

// Toast helper
let toastTimer;
function toast(msg) {
    let el = document.querySelector('.toast');
    if (!el) {
        el = document.createElement('div');
        el.className = 'toast';
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
}

// Re-render whenever state changes.
subscribe(() => {
    // Only re-render the currently visible view.
    paint();
});

// Per-minute tick: advances the baseline burn so deficit/surplus updates live.
setInterval(() => {
    refreshToday();
    tick();
}, 60_000);

// Also refresh when the tab becomes visible again (covers iOS suspend).
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        refreshToday();
        tick();
    }
});

// First-run routing
const lastView = localStorage.getItem(PERSIST_VIEW);
if (!state.profile) {
    navigate('profile');
} else if (lastView && VIEWS[lastView]) {
    navigate(lastView);
} else {
    navigate('today');
}

// Register service worker (only over http(s); skipped on file://)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support optional */ });
    });
}

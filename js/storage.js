const KEY_PROFILE = 'profile';
const KEY_API = 'apiKey';
const KEY_DAYS = 'days';
const KEY_LOG = (date) => `log:${date}`;

function safeParse(s, fallback) {
    if (!s) return fallback;
    try { return JSON.parse(s); } catch { return fallback; }
}

export function getProfile() {
    return safeParse(localStorage.getItem(KEY_PROFILE), null);
}

export function setProfile(profile) {
    localStorage.setItem(KEY_PROFILE, JSON.stringify(profile));
}

export function getApiKey() {
    return localStorage.getItem(KEY_API) || '';
}

export function setApiKey(key) {
    if (key) localStorage.setItem(KEY_API, key);
    else localStorage.removeItem(KEY_API);
}

export function todayKey(date = new Date()) {
    // Local date YYYY-MM-DD
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function getDay(date) {
    const log = safeParse(localStorage.getItem(KEY_LOG(date)), null);
    return log || { food: [], exercise: [] };
}

export function setDay(date, log) {
    localStorage.setItem(KEY_LOG(date), JSON.stringify(log));
    // Maintain index of days that have data.
    const days = new Set(getDays());
    days.add(date);
    localStorage.setItem(KEY_DAYS, JSON.stringify([...days].sort()));
}

export function getDays() {
    return safeParse(localStorage.getItem(KEY_DAYS), []);
}

export function resetAll() {
    const days = getDays();
    days.forEach((d) => localStorage.removeItem(KEY_LOG(d)));
    localStorage.removeItem(KEY_DAYS);
    localStorage.removeItem(KEY_PROFILE);
    localStorage.removeItem(KEY_API);
}

// Free up space by stripping photos from oldest entries.
export function pruneOldPhotos() {
    const days = getDays().slice().sort();
    for (const d of days) {
        const log = getDay(d);
        let changed = false;
        for (const f of log.food) {
            if (f.photo) { delete f.photo; changed = true; }
        }
        if (changed) setDay(d, log);
    }
}

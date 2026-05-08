import * as store from './storage.js';

const listeners = new Set();

export const state = {
    profile: store.getProfile(),
    apiKey: store.getApiKey(),
    today: store.todayKey(),
    log: store.getDay(store.todayKey())
};

export function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

function emit() {
    listeners.forEach((fn) => fn(state));
}

export function setProfile(profile) {
    state.profile = profile;
    store.setProfile(profile);
    emit();
}

export function setApiKey(key) {
    state.apiKey = key;
    store.setApiKey(key);
    emit();
}

export function refreshToday() {
    const k = store.todayKey();
    state.today = k;
    state.log = store.getDay(k);
    emit();
}

export function addFood(entry) {
    state.log.food.push(entry);
    store.setDay(state.today, state.log);
    emit();
}

export function addExercise(entry) {
    state.log.exercise.push(entry);
    store.setDay(state.today, state.log);
    emit();
}

export function deleteFood(id) {
    state.log.food = state.log.food.filter((f) => f.id !== id);
    store.setDay(state.today, state.log);
    emit();
}

export function deleteExercise(id) {
    state.log.exercise = state.log.exercise.filter((e) => e.id !== id);
    store.setDay(state.today, state.log);
    emit();
}

export function tick() {
    // Rolls over to a new day automatically.
    const k = store.todayKey();
    if (k !== state.today) {
        state.today = k;
        state.log = store.getDay(k);
    }
    emit();
}

export function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

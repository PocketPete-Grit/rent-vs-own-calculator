import { state, addExercise, uid } from '../state.js';
import { MET_TABLE, exerciseCalories } from '../calorie-math.js';

export function render(root, navigate, toast) {
    if (!state.profile) {
        root.innerHTML = `<div class="empty">Set up your profile first.</div>`;
        return;
    }

    root.innerHTML = `
      <div class="stack-lg">
        <h1>Log Exercise</h1>
        <div class="card stack">
          <div>
            <div class="label">Activity</div>
            <select id="ex-type">
              ${MET_TABLE.map((m) => `<option value="${m.id}" data-met="${m.met}">${m.label}</option>`).join('')}
            </select>
          </div>
          <div class="grid-2">
            <div>
              <div class="label">Duration (min)</div>
              <input type="number" id="ex-duration" inputmode="numeric" min="1" value="30">
            </div>
            <div>
              <div class="label">Calories burned</div>
              <input type="number" id="ex-calories" inputmode="numeric" min="0" placeholder="auto">
            </div>
          </div>
          <small class="muted">Calories autofill from MET × weight × hours. You can override.</small>
          <button class="btn" id="save-ex">Add to Today</button>
        </div>
      </div>
    `;

    const typeEl = root.querySelector('#ex-type');
    const durEl = root.querySelector('#ex-duration');
    const calEl = root.querySelector('#ex-calories');
    let userOverrode = false;

    function recalc() {
        if (userOverrode) return;
        const opt = typeEl.selectedOptions[0];
        const met = Number(opt.dataset.met);
        const dur = Number(durEl.value) || 0;
        if (!met || !dur) { calEl.value = ''; return; }
        const cals = exerciseCalories({ met, weightKg: state.profile.weightKg, durationMin: dur });
        calEl.value = Math.round(cals);
    }

    typeEl.addEventListener('change', recalc);
    durEl.addEventListener('input', recalc);
    calEl.addEventListener('input', () => { userOverrode = calEl.value !== ''; });
    recalc();

    root.querySelector('#save-ex').addEventListener('click', () => {
        const opt = typeEl.selectedOptions[0];
        const dur = Number(durEl.value);
        const cals = Number(calEl.value);
        if (!dur || dur < 1) return toast('Enter a valid duration.');
        if (!Number.isFinite(cals) || cals < 0) return toast('Enter a valid calorie number.');
        addExercise({
            id: uid(),
            ts: Date.now(),
            name: opt.textContent,
            met: Number(opt.dataset.met) || 0,
            durationMin: dur,
            calories: cals
        });
        toast(`Logged −${Math.round(cals)} cal`);
        navigate('today');
    });
}

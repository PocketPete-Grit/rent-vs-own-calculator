import { state, setProfile, setApiKey } from '../state.js';
import { ACTIVITY_LEVELS, unitsToMetric, tdee, bmr } from '../calorie-math.js';
import { resetAll } from '../storage.js';

export function render(root, navigate, toast) {
    const p = state.profile || {
        sex: 'M', age: 30, weightKg: 75, heightCm: 175,
        activityFactor: 1.55, units: 'metric'
    };

    const isImperial = p.units === 'imperial';
    const weightDisplay = isImperial ? Math.round(p.weightKg / 0.45359237) : p.weightKg;
    const totalIn = p.heightCm / 2.54;
    const heightFt = Math.floor(totalIn / 12);
    const heightIn = Math.round(totalIn - heightFt * 12);
    const heightCmDisplay = Math.round(p.heightCm);

    root.innerHTML = `
      <div class="stack-lg">
        <h1>Profile</h1>

        <div class="card stack">
          <div>
            <div class="label">Units</div>
            <div class="segment" id="units">
              <button data-u="metric"   class="${!isImperial ? 'active' : ''}">Metric (kg / cm)</button>
              <button data-u="imperial" class="${isImperial ? 'active' : ''}">Imperial (lb / ft)</button>
            </div>
          </div>

          <div>
            <div class="label">Sex</div>
            <div class="segment" id="sex">
              <button data-s="M" class="${p.sex==='M'?'active':''}">Male</button>
              <button data-s="F" class="${p.sex==='F'?'active':''}">Female</button>
            </div>
          </div>

          <div class="grid-2">
            <div>
              <div class="label">Age</div>
              <input type="number" id="age" inputmode="numeric" min="10" max="100" value="${p.age}">
            </div>
            <div>
              <div class="label">Weight (${isImperial ? 'lb' : 'kg'})</div>
              <input type="number" id="weight" inputmode="decimal" step="0.1" min="20" value="${Math.round(weightDisplay * 10) / 10}">
            </div>
          </div>

          <div id="height-row">
            ${isImperial ? `
              <div class="grid-2">
                <div>
                  <div class="label">Height (ft)</div>
                  <input type="number" id="height-ft" inputmode="numeric" min="3" max="8" value="${heightFt}">
                </div>
                <div>
                  <div class="label">Height (in)</div>
                  <input type="number" id="height-in" inputmode="numeric" min="0" max="11" value="${heightIn}">
                </div>
              </div>
            ` : `
              <div>
                <div class="label">Height (cm)</div>
                <input type="number" id="height-cm" inputmode="numeric" min="100" max="230" value="${heightCmDisplay}">
              </div>
            `}
          </div>

          <div>
            <div class="label">Activity level</div>
            <select id="activity">
              ${ACTIVITY_LEVELS.map((a) => `<option value="${a.factor}" ${a.factor===p.activityFactor?'selected':''}>${a.label}</option>`).join('')}
            </select>
          </div>

          <div id="preview" class="muted" style="font-size:14px"></div>
          <button class="btn" id="save">Save Profile</button>
        </div>

        <div class="card stack">
          <h3>AI Photo Analysis</h3>
          <div>
            <div class="label">Anthropic API key</div>
            <input type="password" id="api-key" placeholder="sk-ant-..." value="${state.apiKey || ''}">
          </div>
          <div class="warn">Your key is stored only in this browser's localStorage. Direct browser API use is fine for personal testing — never ship this to other people.</div>
          <button class="btn secondary" id="save-key">Save Key</button>
        </div>

        <div class="card stack">
          <h3>Danger zone</h3>
          <button class="btn danger" id="reset">Reset all data</button>
        </div>
      </div>
    `;

    const segGroup = (sel, attr, onPick) => {
        root.querySelectorAll(`${sel} button`).forEach((b) => {
            b.addEventListener('click', () => {
                root.querySelectorAll(`${sel} button`).forEach((x) => x.classList.remove('active'));
                b.classList.add('active');
                onPick(b.dataset[attr]);
            });
        });
    };

    let units = p.units;
    let sex = p.sex;
    segGroup('#units', 'u', (u) => { units = u; rerenderHeight(u); updatePreview(); });
    segGroup('#sex', 's', (s) => { sex = s; updatePreview(); });

    function rerenderHeight(u) {
        const wrap = root.querySelector('#height-row');
        const isImp = u === 'imperial';
        // Convert current weight input between units when toggling.
        const weightEl = root.querySelector('#weight');
        const wLabel = root.querySelector('#weight').previousElementSibling;
        if (isImp) {
            // metric → imperial
            const kg = Number(weightEl.value);
            weightEl.value = Math.round((kg / 0.45359237) * 10) / 10;
            wLabel.textContent = 'Weight (lb)';
            wrap.innerHTML = `
              <div class="grid-2">
                <div>
                  <div class="label">Height (ft)</div>
                  <input type="number" id="height-ft" inputmode="numeric" min="3" max="8" value="${heightFt}">
                </div>
                <div>
                  <div class="label">Height (in)</div>
                  <input type="number" id="height-in" inputmode="numeric" min="0" max="11" value="${heightIn}">
                </div>
              </div>`;
        } else {
            const lb = Number(weightEl.value);
            weightEl.value = Math.round((lb * 0.45359237) * 10) / 10;
            wLabel.textContent = 'Weight (kg)';
            wrap.innerHTML = `
              <div>
                <div class="label">Height (cm)</div>
                <input type="number" id="height-cm" inputmode="numeric" min="100" max="230" value="${heightCmDisplay}">
              </div>`;
        }
        wrap.querySelectorAll('input').forEach((i) => i.addEventListener('input', updatePreview));
        weightEl.addEventListener('input', updatePreview);
    }

    function readForm() {
        const age = Number(root.querySelector('#age').value);
        const activityFactor = Number(root.querySelector('#activity').value);
        const weight = Number(root.querySelector('#weight').value);
        const isImp = units === 'imperial';
        const m = unitsToMetric({
            weight,
            weightUnit: isImp ? 'lb' : 'kg',
            height: isImp ? Number(root.querySelector('#height-ft').value || 0) : Number(root.querySelector('#height-cm').value || 0),
            heightUnit: isImp ? 'in' : 'cm',
            heightInches: isImp ? Number(root.querySelector('#height-in').value || 0) : 0
        });
        return { sex, age, weightKg: m.weightKg, heightCm: m.heightCm, activityFactor, units };
    }

    function updatePreview() {
        try {
            const profile = readForm();
            if (!profile.age || !profile.weightKg || !profile.heightCm) return;
            const b = bmr(profile);
            const t = tdee(profile);
            root.querySelector('#preview').textContent =
                `BMR ≈ ${Math.round(b).toLocaleString()} cal · TDEE ≈ ${Math.round(t).toLocaleString()} cal/day · ${(t/1440).toFixed(2)} cal/min baseline.`;
        } catch {}
    }

    root.querySelectorAll('#age, #weight, #height-cm, #height-ft, #height-in, #activity').forEach((i) => {
        i.addEventListener('input', updatePreview);
    });
    updatePreview();

    root.querySelector('#save').addEventListener('click', () => {
        const profile = readForm();
        if (!profile.age || profile.age < 5) return toast('Enter a valid age.');
        if (!profile.weightKg || profile.weightKg < 20) return toast('Enter a valid weight.');
        if (!profile.heightCm || profile.heightCm < 100) return toast('Enter a valid height.');
        setProfile(profile);
        toast('Profile saved');
        navigate('today');
    });

    root.querySelector('#save-key').addEventListener('click', () => {
        const k = root.querySelector('#api-key').value.trim();
        setApiKey(k);
        toast(k ? 'API key saved' : 'API key cleared');
    });

    root.querySelector('#reset').addEventListener('click', () => {
        if (confirm('Erase profile, API key, and all logged days? This cannot be undone.')) {
            resetAll();
            location.reload();
        }
    });
}

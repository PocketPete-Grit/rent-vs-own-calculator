import { state, addFood, uid } from '../state.js';
import { analyzeFoodImage, fileToResizedDataUrl } from '../ai.js';

export function render(root, navigate, toast) {
    if (!state.profile) {
        root.innerHTML = `<div class="empty">Set up your profile first.</div>`;
        return;
    }

    root.innerHTML = `
      <div class="stack-lg">
        <h1>Log Food</h1>

        <div class="card stack">
          <div class="label">Photo (optional)</div>
          <input type="file" id="food-photo" accept="image/*" capture="environment">
          <div id="photo-area"></div>
          <button class="btn secondary" id="ai-btn" disabled>Analyze with AI</button>
          <div id="ai-status" class="muted" style="font-size:13px"></div>
        </div>

        <div class="card stack">
          <div>
            <div class="label">Food name</div>
            <input type="text" id="food-name" placeholder="e.g. Apple, Caesar salad">
          </div>
          <div>
            <div class="label">Calories</div>
            <input type="number" id="food-calories" inputmode="numeric" min="0" placeholder="0">
          </div>
          <button class="btn" id="save-food">Add to Today</button>
        </div>
      </div>
    `;

    const photoInput = root.querySelector('#food-photo');
    const photoArea = root.querySelector('#photo-area');
    const aiBtn = root.querySelector('#ai-btn');
    const aiStatus = root.querySelector('#ai-status');
    const nameEl = root.querySelector('#food-name');
    const calEl = root.querySelector('#food-calories');

    let photoDataUrl = null;

    photoInput.addEventListener('change', async () => {
        const file = photoInput.files?.[0];
        if (!file) return;
        try {
            photoDataUrl = await fileToResizedDataUrl(file, 512, 0.8);
            photoArea.innerHTML = `<img class="photo-preview" src="${photoDataUrl}" alt="">`;
            aiBtn.disabled = false;
        } catch (err) {
            toast(`Could not load image: ${err.message}`);
        }
    });

    aiBtn.addEventListener('click', async () => {
        if (!photoDataUrl) return;
        if (!state.apiKey) {
            toast('Add your Anthropic API key in Profile.');
            return navigate('profile');
        }
        aiBtn.disabled = true;
        aiStatus.innerHTML = `<span class="spinner"></span>Analyzing photo…`;
        try {
            const result = await analyzeFoodImage(photoDataUrl, state.apiKey);
            nameEl.value = result.name;
            calEl.value = result.calories;
            aiStatus.textContent = `Estimated by Claude · confidence: ${result.confidence}. Edit before saving.`;
        } catch (err) {
            aiStatus.textContent = err.message;
        } finally {
            aiBtn.disabled = false;
        }
    });

    root.querySelector('#save-food').addEventListener('click', () => {
        const name = nameEl.value.trim();
        const cals = Number(calEl.value);
        if (!name) return toast('Enter a food name.');
        if (!Number.isFinite(cals) || cals < 0) return toast('Enter a valid calorie number.');
        addFood({
            id: uid(),
            ts: Date.now(),
            name,
            calories: cals,
            photo: photoDataUrl || undefined,
            source: aiStatus.textContent.startsWith('Estimated') ? 'ai' : 'manual'
        });
        toast(`Added ${Math.round(cals)} cal`);
        navigate('today');
    });
}

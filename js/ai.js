// Claude vision call from the browser. Requires the user's own API key.
// NOTE: storing API keys client-side is fine for personal testing but not
// safe to ship — clearly warned in the Profile screen.

const ENDPOINT = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-6';

const PROMPT = `You are a nutrition estimator. Look at this photo of food and respond with ONLY a single JSON object, no prose, no code fences. Schema:
{"name": "<short food description>", "calories": <integer total calories for everything visible>, "confidence": "low"|"medium"|"high"}
If the image is not food, respond with {"name":"not food","calories":0,"confidence":"low"}.`;

export async function analyzeFoodImage(dataUrl, apiKey) {
    if (!apiKey) throw new Error('No API key set. Add one in the Profile tab.');

    // Strip the data URL prefix, keep mediaType + base64.
    const m = /^data:(image\/\w+);base64,(.+)$/.exec(dataUrl);
    if (!m) throw new Error('Could not read image data.');
    const [, mediaType, b64] = m;

    const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
            model: MODEL,
            max_tokens: 200,
            messages: [{
                role: 'user',
                content: [
                    { type: 'image', source: { type: 'base64', media_type: mediaType, data: b64 } },
                    { type: 'text', text: PROMPT }
                ]
            }]
        })
    });

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Claude API error ${res.status}: ${text.slice(0, 200)}`);
    }

    const data = await res.json();
    const text = (data.content || []).map((c) => c.text || '').join('').trim();
    return parseJson(text);
}

function parseJson(text) {
    // Tolerate accidental code fences or surrounding prose.
    const fence = text.match(/```(?:json)?\s*([\s\S]+?)```/);
    if (fence) text = fence[1].trim();
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end < 0) throw new Error('AI did not return JSON.');
    const obj = JSON.parse(text.slice(start, end + 1));
    return {
        name: String(obj.name || 'Food'),
        calories: Math.max(0, Math.round(Number(obj.calories) || 0)),
        confidence: ['low', 'medium', 'high'].includes(obj.confidence) ? obj.confidence : 'low'
    };
}

// Resize a File to ≤512px JPEG dataURL to keep localStorage happy.
export function fileToResizedDataUrl(file, maxDim = 512, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                const w = Math.round(img.width * scale);
                const h = Math.round(img.height * scale);
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => reject(new Error('Could not decode image.'));
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

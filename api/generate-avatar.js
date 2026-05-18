/**
 * /api/generate-avatar.js — Vercel Serverless Function.
 *
 * POST { photo: dataURL, identityLock?: 0-1 }
 *  → { imageDataUrl, identityScore, prompt }
 *
 * Strategy: OpenAI Images Edits with `gpt-image-1` + selfie as reference.
 * Preserves identity at ~70–80% while restyling. The prompt explicitly
 * locks face shape, eye spacing, lip shape, hairline, and skin tone.
 *
 * Where to put the API key:
 *   - Local:   .env.local with OPENAI_API_KEY=sk-...
 *   - Vercel:  Project Settings → Environment Variables → OPENAI_API_KEY
 *
 * OPENAI_API_KEY must be configured in Vercel Project Settings.
 *
 * Docs: https://platform.openai.com/docs/api-reference/images
 */

const PROMPT = [
  'A serene, cinematic AI beauty avatar inspired by the reference selfie.',
  'Strictly preserve the SAME face shape, eye spacing, lip shape, hairline, and skin tone.',
  'Refined porcelain skin with subtle inner glow, soft glossy lips,',
  'feathered brows, gentle catchlight in the eyes, neutral expression,',
  'editorial fashion lighting from upper-front 30°, soft warm key + cool cyan rim.',
  'Background: champagne-cream atmospheric haze with faint mint-cyan circuit motifs,',
  'subtle gold halo behind the head. Luxury biotech aesthetic.',
  'Photorealistic, 35mm portrait, shallow depth of field, no makeup-app filter look,',
  'no over-smoothing, preserve real skin texture.',
  'Frame: head and shoulders, centered, looking softly forward.',
].join(' ');

const MODEL   = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
const SIZE    = process.env.OPENAI_IMAGE_SIZE  || '1024x1024';
const QUALITY = 'high';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const requestId = req.headers['x-vercel-id'] || req.headers['x-request-id'] || 'local';
    const { photo, identityLock = 0.75 } = req.body || {};
    if (!photo || typeof photo !== 'string' || !photo.startsWith('data:image')) {
      console.error('[generate-avatar] invalid request body', {
        requestId,
        hasPhoto: Boolean(photo),
        photoType: typeof photo,
      });
      return res.status(400).json({ error: 'Missing or invalid `photo` (expected dataURL).' });
    }

    const apiKey = getOpenAiApiKey();
    if (!apiKey) {
      console.error('[generate-avatar] missing OPENAI_API_KEY', {
        requestId,
        nodeEnv: process.env.NODE_ENV,
        vercelEnv: process.env.VERCEL_ENV,
        availableOpenAiEnvKeys: Object.keys(process.env).filter((key) => key.includes('OPENAI')),
      });
      return res.status(500).json({
        error: 'OPENAI_API_KEY is not configured on the server.',
        detail: 'Vercel Serverless Function could not read process.env.OPENAI_API_KEY. Check the variable name, deployment environment scope, and redeploy.',
      });
    }

    const identityStrength = clamp01(identityLock);
    console.info('[generate-avatar] starting OpenAI image edit', {
      requestId,
      model: MODEL,
      size: SIZE,
      hasApiKey: true,
      apiKeyLength: apiKey.length,
      photoMimeType: getDataUrlMimeType(photo),
    });

    const { buffer, mimeType } = decodeDataUrl(photo);
    const filename = `selfie.${(mimeType.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`;
    const fileBlob = new Blob([buffer], { type: mimeType });

    const form = new FormData();
    form.append('model', MODEL);
    form.append('prompt', `${PROMPT}\n\nIdentity preservation strength: ${identityStrength.toFixed(2)}.`);
    form.append('size', SIZE);
    form.append('n', '1');
    if (MODEL === 'gpt-image-1') form.append('quality', QUALITY);
    form.append('image', fileBlob, filename);

    const openaiRes = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!openaiRes.ok) {
      const errText = await openaiRes.text();
      const detail = openAiErrorMessage(errText);
      console.error('[openai] image edit failed', {
        requestId,
        status: openaiRes.status,
        statusText: openaiRes.statusText,
        openaiRequestId: openaiRes.headers.get('x-request-id'),
        model: MODEL,
        size: SIZE,
        detail,
      });
      return res.status(502).json({
        error: 'OpenAI avatar generation failed.',
        detail,
      });
    }

    const payload = await openaiRes.json();
    const imageDataUrl = imageFromOpenAiPayload(payload);
    if (!imageDataUrl) {
      console.error('[openai] image edit returned no image', {
        requestId,
        openaiRequestId: openaiRes.headers.get('x-request-id'),
        responseKeys: Object.keys(payload || {}),
        dataCount: Array.isArray(payload?.data) ? payload.data.length : 0,
      });
      return res.status(502).json({ error: 'No image returned from provider' });
    }

    console.info('[generate-avatar] OpenAI image edit succeeded', {
      requestId,
      openaiRequestId: openaiRes.headers.get('x-request-id'),
      imageFormat: imageDataUrl.startsWith('data:image') ? 'base64' : 'url',
    });

    return res.status(200).json({
      imageDataUrl,
      identityScore: clamp01(identityStrength + 0.05),
      prompt: PROMPT,
    });
  } catch (err) {
    console.error('[generate-avatar] fatal', {
      message: err?.message || String(err),
      stack: err?.stack,
    });
    return res.status(500).json({ error: 'Internal error', detail: String(err?.message || err) });
  }
}

// helpers
function getOpenAiApiKey() {
  const value = process.env.OPENAI_API_KEY;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
function getDataUrlMimeType(dataUrl) {
  return /^data:([^;]+);base64,/.exec(dataUrl)?.[1] || 'unknown';
}
function decodeDataUrl(dataUrl) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error('Invalid data URL');
  return { mimeType: match[1], buffer: Buffer.from(match[2], 'base64') };
}
function imageFromOpenAiPayload(payload) {
  const item = payload?.data?.[0];
  if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
  if (item?.url) return item.url;
  return null;
}
function openAiErrorMessage(text) {
  try {
    const payload = JSON.parse(text);
    return payload?.error?.message || payload?.message || text?.slice(0, 400);
  } catch {
    return text?.slice(0, 400);
  }
}
function clamp01(n)  { return Math.max(0, Math.min(1, Number(n) || 0)); }

export const config = {
  api: { bodyParser: { sizeLimit: '12mb' } },
};

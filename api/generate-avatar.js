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

const PROMPT = `Transform this person into a high-end beauty avatar in the LAFENICE/EVE aesthetic, preserving 70-80% of their original facial identity.

PRESERVE (must remain recognizable):
- Exact face shape and bone structure
- Eye size, shape, spacing, and natural color
- Eyebrow shape and arch
- Nose shape and proportions
- Lip shape and natural fullness
- Skin tone (warm or cool undertone)
- Hair color and general style
- Distinguishing features

ENHANCE (beauty refinement):
- Skin: poreless, luminous, dewy finish like K-beauty glass skin
- Eyes: bright, well-defined, subtle natural makeup with soft eyeliner
- Lips: hydrated with natural pink or coral tint
- Hair: silky, perfectly styled, professional salon finish
- Overall: gentle airbrushing while keeping identity clear

STYLE:
- Photorealistic, NOT cartoon or illustration
- High-end beauty campaign quality (think Vogue Korea, Sulwhasoo, La Mer)
- Soft warm lighting with subtle golden/champagne glow
- Clean elegant background (cream, warm beige, or soft champagne)
- Head and shoulders portrait composition
- Neutral expression with subtle confidence
- Minimal jewelry (delicate pearl earring or none)
- Premium, sophisticated, refined feeling
- The result should look like an elevated mirror of the person - clearly them, but at their most beautiful and composed`;

const MODEL   = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
const SIZE    = process.env.OPENAI_IMAGE_SIZE  || '1024x1024';
const QUALITY = 'high';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const requestId = req.headers['x-vercel-id'] || req.headers['x-request-id'] || 'local';
    const { photo, imageBase64, identityLock = 0.75 } = req.body || {};
    const sourceImage = photo || imageBase64;
    if (!sourceImage || typeof sourceImage !== 'string') {
      console.error('[generate-avatar] invalid request body', {
        requestId,
        hasPhoto: Boolean(photo),
        hasImageBase64: Boolean(imageBase64),
        sourceType: typeof sourceImage,
      });
      return res.status(400).json({
        error: 'Missing image input.',
        detail: 'Request body must contain `photo` or `imageBase64` as a data URL or base64 string.',
      });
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
        error: 'OPENAI_API_KEY not configured',
        detail: 'Vercel Serverless Function could not read process.env.OPENAI_API_KEY. Check that the variable name is exactly OPENAI_API_KEY, the Production scope is enabled, and the project was redeployed after setting it.',
        diagnostic: {
          hasKey: false,
          vercelEnv: process.env.VERCEL_ENV || 'unknown',
          availableEnvKeys: Object.keys(process.env).filter(
            (key) => key.includes('OPENAI') || key.includes('API')
          ),
        },
      });
    }

    if (!apiKey.startsWith('sk-')) {
      console.error('[generate-avatar] invalid OPENAI_API_KEY format', {
        requestId,
        keyPrefix: apiKey.slice(0, 5),
      });
      return res.status(500).json({
        error: 'OPENAI_API_KEY format invalid',
        detail: `The key should start with "sk-" or "sk-proj-". Got: ${apiKey.slice(0, 5)}...`,
      });
    }

    const identityStrength = clamp01(identityLock);
    const { buffer, mimeType } = decodeImageInput(sourceImage);
    if (buffer.length < 1000) {
      return res.status(400).json({
        error: 'Image too small',
        detail: `Image buffer is only ${buffer.length} bytes, expected at least 1KB.`,
      });
    }
    if (buffer.length > 4 * 1024 * 1024) {
      return res.status(400).json({
        error: 'Image too large',
        detail: `Image is ${(buffer.length / 1024 / 1024).toFixed(2)}MB, OpenAI image edit limit is 4MB.`,
      });
    }

    console.info('[generate-avatar] starting OpenAI image edit', {
      requestId,
      model: MODEL,
      size: SIZE,
      hasApiKey: true,
      apiKeyLength: apiKey.length,
      apiKeyType: apiKey.startsWith('sk-proj-') ? 'project' : 'user',
      photoMimeType: mimeType,
      imageBytes: buffer.length,
    });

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

    const payload = await readJsonResponse(openaiRes);
    if (!openaiRes.ok) {
      const detail = openAiErrorMessage(payload);
      console.error('[openai] image edit failed', {
        requestId,
        status: openaiRes.status,
        statusText: openaiRes.statusText,
        openaiRequestId: openaiRes.headers.get('x-request-id'),
        model: MODEL,
        size: SIZE,
        detail,
        rawError: payload?.error,
      });
      return res.status(openaiRes.status).json({
        error: 'OpenAI avatar generation failed.',
        detail,
        code: payload?.error?.code,
        type: payload?.error?.type,
      });
    }

    const imageDataUrl = await imageFromOpenAiPayload(payload);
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
      success: true,
      imageDataUrl,
      image: imageDataUrl,
      identityScore: clamp01(identityStrength + 0.05),
      prompt: PROMPT,
      model: MODEL,
      timestamp: new Date().toISOString(),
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
function decodeImageInput(input) {
  if (input.startsWith('data:')) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(input);
    if (!match) throw new Error('Invalid data URL format');
    return { mimeType: match[1], buffer: Buffer.from(match[2], 'base64') };
  }
  return { mimeType: 'image/png', buffer: Buffer.from(input, 'base64') };
}
async function imageFromOpenAiPayload(payload) {
  const item = payload?.data?.[0];
  if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
  if (item?.url) {
    const response = await fetch(item.url);
    if (!response.ok) throw new Error(`Failed to download generated image: HTTP ${response.status}`);
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return `data:image/png;base64,${base64}`;
  }
  return null;
}
async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
function openAiErrorMessage(payload) {
  const errorCode = payload?.error?.code;
  const errorType = payload?.error?.type;
  const errorMessage = payload?.error?.message || payload?.message || 'Unknown OpenAI API error';
  if (errorCode === 'invalid_api_key') {
    return 'OpenAI API key is invalid. Please check your key at https://platform.openai.com/api-keys';
  }
  if (errorCode === 'insufficient_quota') {
    return 'OpenAI account has insufficient credits. Please add credits at https://platform.openai.com/account/billing';
  }
  if (errorCode === 'rate_limit_exceeded') {
    return 'OpenAI rate limit exceeded. Please try again in a moment.';
  }
  if (errorType === 'image_generation_user_error') {
    return 'OpenAI declined to generate this image. Try a different photo or adjust the input.';
  }
  if (errorCode === 'model_not_found') {
    return 'The gpt-image-1 model requires verified organization access. Apply for access at https://platform.openai.com/settings/organization/general or set OPENAI_IMAGE_MODEL to an available image edit model.';
  }
  return errorMessage;
}
function clamp01(n)  { return Math.max(0, Math.min(1, Number(n) || 0)); }

export const config = {
  api: { bodyParser: { sizeLimit: '12mb' } },
  maxDuration: 60,
};

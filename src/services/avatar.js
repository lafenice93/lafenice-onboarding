/**
 * avatar.js — client-side wrapper for the avatar generation API.
 *
 * The actual OpenAI call happens server-side in /api/generate-avatar.js.
 * Never expose OPENAI_API_KEY to the browser.
 */
export async function generateAvatar(photoDataUrl, opts = {}) {
  if (!photoDataUrl) throw new Error('No photo provided');

  const res = await fetch('/api/generate-avatar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      photo: photoDataUrl,
      identityLock: opts.identityLock ?? 0.75,
      aesthetic: opts.aesthetic ?? 'lafenice_default',
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const detail = typeof err?.detail === 'string' ? err.detail : null;
    throw new Error(detail || err?.error || `Avatar API failed (${res.status})`);
  }

  const payload = await res.json();
  if (!payload?.imageDataUrl) {
    throw new Error('Avatar API did not return an image.');
  }

  return payload;
}

/**
 * future.js — v2 service stubs.
 * Wire these up when adding voice, beauty analysis, and recommendations.
 */

// VOICE — ElevenLabs / OpenAI TTS / Cartesia. Wire up at /api/voice.
export async function synthesizeVoice(text, voiceId = 'eve_default') {
  console.warn('[voice] stub — implement /api/voice');
  return { audioUrl: null, voiceId, placeholder: true, text };
}

// BEAUTY ANALYSIS — mediapipe / Perfect Corp / Haut.AI. Wire up at /api/analyze-face.
export async function analyzeFace(photoDataUrl) {
  console.warn('[beauty] stub — implement /api/analyze-face');
  return {
    placeholder: true,
    regions: {
      skin:    { score: 0.82, signal: 'glow' },
      eyes:    { score: 0.78, signal: 'soft' },
      lips:    { score: 0.85, signal: 'hydrated' },
      contour: { score: 0.80, signal: 'sculpted' },
      brows:   { score: 0.77, signal: 'natural' },
    },
    overallMood: 'composed',
  };
}

// MAKEUP/HAIR RECOMMENDATION — context-aware look ranking.
export async function recommendLook({ beauty, cyclePhase, weather, mood } = {}) {
  console.warn('[recommend] stub — implement /api/recommend');
  return {
    placeholder: true,
    suggested: [
      { id: 'natural_glow',  name: 'Natural Glow',  match: 0.94 },
      { id: 'office_clean',  name: 'Office Clean',  match: 0.88 },
      { id: 'romantic_date', name: 'Romantic Date', match: 0.71 },
    ],
  };
}

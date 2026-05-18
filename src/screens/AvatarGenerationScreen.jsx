import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { generateAvatar } from '../services/avatar.js';

const STAGES = [
  'READING FEATURES',
  'MAPPING IDENTITY',
  'RENDERING AVATAR',
  'POLISHING FRAME',
];

export default function AvatarGenerationScreen() {
  const { capture, setAvatar, goTo, SCREENS, setError, screen } = useApp();
  const [progress, setProgress] = useState(0);
  const [stage, setStage]       = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (screen !== SCREENS.GENERATE) {
      started.current = false;
      setProgress(0);
      setStage(0);
      return;
    }
    if (started.current || !capture) return;
    started.current = true;

    let cancelled = false;
    const pTimer = setInterval(() => {
      setProgress((p) => (p < 92 ? p + (p < 70 ? 1.8 : 0.5) : p));
    }, 220);
    const sTimer = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 2200);

    (async () => {
      try {
        setError(null);
        const result = await generateAvatar(capture, { identityLock: 0.75 });
        if (cancelled) return;
        setAvatar({
          imageDataUrl: result.imageDataUrl,
          identityScore: result.identityScore ?? 0.78,
        });
        setError(null);
        setProgress(100);
        setTimeout(() => !cancelled && goTo(SCREENS.RESULT), 500);
      } catch (e) {
        console.error(e);
        if (cancelled) return;
        setError(e?.message || 'Avatar 생성에 문제가 있었어요.');
        setAvatar({ imageDataUrl: null, identityScore: 0, failed: true });
        goTo(SCREENS.RESULT);
      }
    })();

    return () => {
      cancelled = true;
      clearInterval(pTimer);
      clearInterval(sTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  return (
    <section className="s-generate">
      <div className="gen-aura">
        <div className="gen-orb">EVE</div>
      </div>

      <h2 className="gen-title">Composing your mirror</h2>
      <p className="gen-sub">
        당신의 얼굴 신호를 읽어<br />
        조용히 정돈된 형태로 옮기는 중입니다.
      </p>

      <div className="gen-progress"><span style={{ width: `${Math.round(progress)}%` }} /></div>
      <div className="gen-stage">· {STAGES[stage]} ·</div>
    </section>
  );
}

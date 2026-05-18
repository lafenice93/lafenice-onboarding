import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import GlassButton from '../components/GlassButton.jsx';
import BackButton from '../components/BackButton.jsx';

export default function AvatarResultScreen() {
  const { avatar, error, goTo, SCREENS, reset } = useApp();
  const [saved, setSaved] = useState(false);

  const handleRegenerate = () => goTo(SCREENS.GENERATE);
  const handleContinue   = () => {
    // TODO: route to the next onboarding step (Cycle, Birth data, Lifestyle).
    console.info('[continue] hand off to next onboarding step');
    reset();
  };
  const handleSave = () => {
    // TODO: POST { avatar.imageDataUrl, identityScore } to /api/profile
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const score = Math.round((avatar?.identityScore ?? 0.78) * 100);

  return (
    <section className="s-result">
      <BackButton onClick={() => goTo(SCREENS.CAMERA)} />

      <header className="result-head">
        <div className="pill">Your private mirror for face, cycle, and ritual.</div>
        <div className="title">EVE<i> (이브)</i> 입니다.</div>
        <div className="sub">당신을 대신해 보여주고 설명하는 정중한 인터페이스입니다.</div>
      </header>

      <div className="avatar-stage">
        <svg className="avatar-circuits" viewBox="0 0 400 400" fill="none" stroke="rgba(255,235,200,.75)" strokeWidth="1" aria-hidden>
          <circle cx="200" cy="200" r="170" strokeOpacity=".45" />
          <circle cx="200" cy="200" r="190" strokeOpacity=".25" />
          <path d="M30 200 H82 L92 190 H120 L130 200 H156" />
          <path d="M370 200 H318 L308 210 H280 L270 200 H244" />
          <path d="M60 260 H110 L120 248" />
          <path d="M340 140 H290 L280 152" />
          <circle cx="82"  cy="200" r="3" fill="rgba(255,235,200,.95)" />
          <circle cx="318" cy="200" r="3" fill="rgba(255,235,200,.95)" />
          <circle cx="110" cy="260" r="2" fill="rgba(255,235,200,.95)" />
          <circle cx="290" cy="140" r="2" fill="rgba(255,235,200,.95)" />
        </svg>

        <div className="avatar-portrait">
          {avatar?.imageDataUrl ? (
            <img src={avatar.imageDataUrl} alt="Your AI avatar" />
          ) : (
            <div style={{ width: '100%', height: '100%' }} />
          )}
          <div className="avatar-blink" />
        </div>
        <div className="avatar-halo" />
        <div className="identity-pill">IDENTITY · {score}%</div>
      </div>

      {(error || avatar?.failed) ? (
        <div className="error-card">
          <b>아바타 생성에 실패했어요.</b><br />
          {error || '잠시 후 다시 시도해주세요.'}
        </div>
      ) : null}

      <div className="result-actions">
        <GlassButton variant="outline" onClick={handleRegenerate}>↺ Regenerate</GlassButton>
        <GlassButton variant="gold"    onClick={handleContinue}>Continue →</GlassButton>
        <GlassButton variant="ghost"   onClick={handleSave}>{saved ? '✓ Saved' : '♡ Save Profile'}</GlassButton>
      </div>
    </section>
  );
}

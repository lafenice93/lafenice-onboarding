import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import useCamera from '../hooks/useCamera.js';
import BrandMark from '../components/BrandMark.jsx';
import BackButton from '../components/BackButton.jsx';
import FaceMeshOverlay from '../components/FaceMeshOverlay.jsx';

/**
 * CameraCaptureScreen — matches the reference image exactly.
 *
 * Layout (top → bottom):
 *   1. LAFENICE wordmark
 *   2. "얼굴 캡처" subtitle
 *   3. Mint progress bar (75% — we're on step 3 of 4)
 *   4. "Step 3 of 4" small label
 *   5. Mint-bordered viewport with LIVE camera + face mesh overlay
 *      + "랜드마크 인식" label at bottom of viewport
 *   6. Glass card:
 *        - "얼굴의 비율, 결, 시그널을 정밀하게 읽고 있습니다."
 *        - chips: 눈썹 · 눈 · 입술 · 윤곽 · 피부결 (animated)
 *        - mini progress bar that climbs while scanning
 *   7. Mint CTA pill: "사진 촬영" → after tap "아바타 매핑 중…" with spinner
 *
 * Camera flow:
 *   - User taps Apple/Google → arrives here
 *   - useEffect auto-calls camera.start() (most browsers auto-prompt)
 *   - If denied/error, the viewport shows a permission card with a retry button
 *   - Once active, video streams and the mesh overlay paints on top
 *   - User taps "사진 촬영" → capture() → setCapture(dataUrl) → goTo(GENERATE)
 */

const CHIPS = [
  { id: 'brows',   label: '눈썹',
    ico: <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2 6 Q 7 2.5 12 6" /></svg> },
  { id: 'eyes',    label: '눈',
    ico: <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1 7 Q 7 2 13 7 Q 7 12 1 7Z" /><circle cx="7" cy="7" r="1.8" fill="currentColor" stroke="none" /></svg> },
  { id: 'lips',    label: '입술',
    ico: <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1 7 Q 4 4 7 7 Q 10 4 13 7 Q 7 11 1 7Z" /></svg> },
  { id: 'contour', label: '윤곽',
    ico: <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><ellipse cx="7" cy="7" rx="3.5" ry="5" /></svg> },
  { id: 'skin',    label: '피부결',
    ico: <svg viewBox="0 0 14 14" fill="currentColor"><circle cx="3" cy="3" r=".9" /><circle cx="7" cy="3" r=".9" /><circle cx="11" cy="3" r=".9" /><circle cx="3" cy="7" r=".9" /><circle cx="7" cy="7" r=".9" /><circle cx="11" cy="7" r=".9" /><circle cx="3" cy="11" r=".9" /><circle cx="7" cy="11" r=".9" /><circle cx="11" cy="11" r=".9" /></svg> },
];

export default function CameraCaptureScreen() {
  const { goTo, SCREENS, setCapture, screen } = useApp();
  const { videoRef, status, error, start, stop, capture } = useCamera();
  const [scanPct, setScanPct] = useState(0);
  const [shooting, setShooting] = useState(false);

  // Auto-request camera when the user lands here.
  useEffect(() => {
    if (screen === SCREENS.CAMERA && status === 'idle') start();
    return () => {
      if (screen !== SCREENS.CAMERA) stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // Animated scan percentage — climbs while video is active.
  useEffect(() => {
    if (status !== 'active') { setScanPct(0); return; }
    let raf;
    const startT = performance.now();
    const tick = (t) => {
      const elapsed = (t - startT) / 1000;
      // ease from 0 → ~92% over ~8s, then idle
      const target = Math.min(92, elapsed * 11.5);
      setScanPct(target);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status]);

  // Step 3 of 4 → bar is at 75%
  const stepBarPct = 75;
  const pct = Math.round(scanPct);

  const onShoot = async () => {
    if (shooting) return;
    setShooting(true);
    // tiny shutter delay so user sees "촬영 중…" pulse
    await new Promise((r) => setTimeout(r, 280));
    const dataUrl = capture();
    if (!dataUrl) {
      setShooting(false);
      return;
    }
    setCapture(dataUrl);
    stop();
    goTo(SCREENS.GENERATE);
  };

  return (
    <section className="s-camera">
      <BackButton onClick={() => { stop(); goTo(SCREENS.LOGIN); }} />

      <header className="cam-head">
        <BrandMark size="md" />
        <div className="ko">얼굴 캡처</div>
      </header>

      <div className="cam-progress-bar"><span style={{ width: `${stepBarPct}%` }} /></div>
      <div className="cam-step">Step 3 of 4</div>

      <div className="cam-viewport">
        {/* Live video — always rendered so videoRef is set even before stream attaches */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          style={{ display: status === 'active' ? 'block' : 'none' }}
        />

        {/* Face mesh canvas overlay (only paints while active) */}
        <FaceMeshOverlay videoRef={videoRef} active={status === 'active'} />

        {/* Concentric mint rings */}
        {status === 'active' && (
          <div className="cam-rings">
            <div className="cam-ring" />
            <div className="cam-ring r2" />
            <div className="cam-ring r3" />
            <div className="cam-ring r4" />
          </div>
        )}

        {/* Centered label */}
        {status === 'active' && <div className="cam-label">랜드마크 인식</div>}

        {/* Placeholder when camera not yet active */}
        {status !== 'active' && (
          <div className="cam-placeholder">
            <div className="ico">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M4 7h4l2-3h4l2 3h4v13H4z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </div>
            <h3>{statusTitle(status)}</h3>
            <p>{error || statusMsg(status)}</p>
            <button className="pbtn" onClick={start} disabled={status === 'requesting'}>
              {status === 'requesting' ? '카메라 여는 중…' : status === 'denied' ? '다시 시도' : '카메라 허용'}
            </button>
          </div>
        )}
      </div>

      <div className="cam-card">
        <p className="desc">얼굴의 비율, 결, 시그널을<br />정밀하게 읽고 있습니다.</p>

        <div className="chips">
          {CHIPS.map((c, i) => {
            const threshold = (i + 1) * (100 / CHIPS.length);
            const done = pct >= threshold;
            const scanning = !done && pct >= threshold - (100 / CHIPS.length);
            return (
              <div key={c.id} className={`chip ${done ? 'done' : scanning ? 'scanning' : ''}`}>
                <span className="chip-ico">{c.ico}</span>{c.label}
              </div>
            );
          })}
        </div>

        <div className="mini-progress">
          <div className="pct">{pct}%</div>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>

      <button
        className="cam-cta"
        onClick={onShoot}
        disabled={status !== 'active' || shooting || pct < 60}
      >
        {shooting ? (
          <>
            <span className="spinner" />
            아바타 매핑 중…
          </>
        ) : pct < 60 ? (
          <>· 얼굴 신호 분석 중 ·</>
        ) : (
          <>사진 촬영 →</>
        )}
      </button>
    </section>
  );
}

function statusTitle(s) {
  switch (s) {
    case 'denied':       return '카메라 권한 필요';
    case 'unavailable':  return '카메라 사용 불가';
    case 'error':        return '카메라 오류';
    case 'requesting':   return '카메라 여는 중';
    default:             return 'Mirror access';
  }
}
function statusMsg(s) {
  switch (s) {
    case 'denied':       return '브라우저 주소창의 카메라 아이콘에서 권한을 허용하고 다시 시도해주세요.';
    case 'unavailable':  return '이 브라우저는 카메라 API를 지원하지 않아요.';
    case 'requesting':   return '권한 요청이 떠 있으면 "허용"을 선택해주세요.';
    default:             return '얼굴을 정중하게 읽기 위해 전면 카메라에 잠깐 접근할게요.';
  }
}

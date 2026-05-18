import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useCamera — production-grade getUserMedia wrapper.
 *
 * status:
 *   'idle'        nothing started yet
 *   'requesting'  permission prompt is open
 *   'active'      camera streaming
 *   'denied'      user blocked the permission
 *   'unavailable' no camera or browser doesn't support getUserMedia
 *   'error'       any other error (e.g. NotReadableError, OverconstrainedError)
 *
 * Returns: { videoRef, status, error, start(), stop(), capture() }
 *
 * CRITICAL — Camera APIs require a secure origin:
 *   - https:// pages, or
 *   - http://localhost / http://127.0.0.1
 * Insecure HTTP from a LAN IP will fail with "navigator.mediaDevices is undefined"
 * on most browsers. Use Vercel (auto HTTPS) or `vite --https` for LAN testing.
 */
export default function useCamera({ width = 720, height = 960 } = {}) {
  const videoRef  = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [error,  setError]  = useState(null);

  const stop = useCallback(() => {
    const s = streamRef.current;
    if (s) {
      s.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      try { videoRef.current.srcObject = null; } catch { /* noop */ }
    }
    setStatus('idle');
  }, []);

  const start = useCallback(async () => {
    setError(null);

    // Secure context check
    if (!window.isSecureContext) {
      setStatus('error');
      setError('카메라는 HTTPS 또는 localhost에서만 사용할 수 있어요.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('unavailable');
      setError('이 브라우저는 카메라 API를 지원하지 않아요.');
      return;
    }

    setStatus('requesting');

    // Try with ideal constraints first; if that fails, fall back to bare facingMode.
    const tryGet = async (constraints) => navigator.mediaDevices.getUserMedia(constraints);

    let stream;
    try {
      stream = await tryGet({
        audio: false,
        video: {
          facingMode: 'user',
          width:  { ideal: width },
          height: { ideal: height },
        },
      });
    } catch (e1) {
      if (e1?.name === 'OverconstrainedError' || e1?.name === 'NotReadableError') {
        try {
          stream = await tryGet({ audio: false, video: { facingMode: 'user' } });
        } catch (e2) {
          return failWith(e2);
        }
      } else {
        return failWith(e1);
      }
    }

    streamRef.current = stream;
    const video = videoRef.current;
    if (video) {
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      video.setAttribute('webkit-playsinline', 'true');
      video.muted = true;
      try { await video.play(); } catch { /* iOS may need a user gesture; that's OK */ }
    }
    setStatus('active');

    function failWith(e) {
      console.error('[camera]', e);
      const denied = e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError' || e?.name === 'SecurityError';
      setStatus(denied ? 'denied' : 'error');
      setError(prettyError(e));
    }
  }, [width, height]);

  /** Capture current frame as JPEG dataURL, un-mirrored. Returns null if video isn't ready. */
  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;
    const w = video.videoWidth  || width;
    const h = video.videoHeight || height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    // un-mirror so saved JPEG matches real life
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.9);
  }, [width, height]);

  useEffect(() => () => {
    const s = streamRef.current;
    if (s) s.getTracks().forEach((t) => t.stop());
  }, []);

  return { videoRef, status, error, start, stop, capture };
}

function prettyError(e) {
  if (!e) return '알 수 없는 오류가 발생했어요.';
  switch (e.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return '카메라 권한이 차단되어 있어요. 브라우저 주소창의 카메라 아이콘에서 권한을 허용해주세요.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '연결된 카메라를 찾을 수 없어요.';
    case 'NotReadableError':
    case 'TrackStartError':
      return '카메라가 다른 앱에서 사용 중이에요. 다른 앱을 닫고 다시 시도해주세요.';
    case 'OverconstrainedError':
      return '요청한 카메라 설정을 지원하지 않는 기기예요.';
    case 'SecurityError':
      return '보안 정책에 의해 카메라 접근이 차단됐어요. HTTPS에서 다시 시도해주세요.';
    default:
      return e.message || String(e);
  }
}

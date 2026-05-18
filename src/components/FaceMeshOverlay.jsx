import { useEffect, useRef } from 'react';

/**
 * FaceMeshOverlay
 * Renders a mint face-mesh visualization on top of a <video> element.
 *
 * Strategy:
 *   1. If the browser exposes the experimental `FaceDetector` API
 *      (Chrome on Android), we use it to get a real bounding box and
 *      key landmarks and draw a contextual mesh.
 *   2. Otherwise (Safari, desktop Chrome), we draw a stylized static
 *      mesh that animates subtly — visually equivalent to the
 *      reference images and works everywhere.
 *
 * The canvas mirrors the same way the parent <video> does (scaleX(-1)),
 * which is applied in CSS.
 */
export default function FaceMeshOverlay({ videoRef, active = false }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const detectorRef = useRef(null);
  const phaseRef = useRef(0);

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Try real face detection if available
    try {
      if ('FaceDetector' in window && !detectorRef.current) {
        // eslint-disable-next-line no-undef
        detectorRef.current = new FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      }
    } catch { /* ignore */ }

    const resize = () => {
      const r = video.getBoundingClientRect();
      canvas.width  = Math.max(1, Math.round(r.width  * (window.devicePixelRatio || 1)));
      canvas.height = Math.max(1, Math.round(r.height * (window.devicePixelRatio || 1)));
      canvas.style.width  = `${r.width}px`;
      canvas.style.height = `${r.height}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(video);

    const ctx = canvas.getContext('2d');

    let lastBox = null;
    let detectBusy = false;
    let detectTick = 0;

    const tick = async () => {
      phaseRef.current += 0.012;
      detectTick++;

      // run detection every ~8 frames if available
      if (detectorRef.current && !detectBusy && detectTick % 8 === 0 && video.readyState >= 2) {
        detectBusy = true;
        try {
          const faces = await detectorRef.current.detect(video);
          if (faces && faces[0]) {
            const b = faces[0].boundingBox;
            // map video coords → canvas coords
            const sx = canvas.width  / video.videoWidth;
            const sy = canvas.height / video.videoHeight;
            lastBox = {
              x: b.x * sx,
              y: b.y * sy,
              w: b.width  * sx,
              h: b.height * sy,
            };
          }
        } catch { /* ignore */ }
        detectBusy = false;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // determine target rect — detected face OR center fallback
      const cw = canvas.width;
      const ch = canvas.height;
      const face = lastBox || {
        x: cw * 0.20,
        y: ch * 0.15,
        w: cw * 0.60,
        h: ch * 0.70,
      };

      drawMesh(ctx, face, phaseRef.current);

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [active, videoRef]);

  return <canvas ref={canvasRef} className="mesh-canvas" />;
}

/* ── draw a stylized animated face mesh ─────────────────── */
function drawMesh(ctx, face, phase) {
  const { x, y, w, h } = face;
  const cx = x + w / 2;
  const cy = y + h / 2;

  // Outer face oval — soft mint stroke
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';

  // base mesh color with subtle pulse
  const pulse = 0.55 + Math.sin(phase * 3) * 0.15;
  const mintBase = `rgba(127, 217, 184, ${pulse})`;
  const mintFaint = `rgba(127, 217, 184, ${pulse * 0.35})`;

  // ── lattice grid clipped to face oval ──
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.42, h * 0.46, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.strokeStyle = mintFaint;
  ctx.lineWidth = 0.8;

  // longitudinal curves
  for (let i = -6; i <= 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    for (let yy = -h * 0.5; yy <= h * 0.5; yy += 4) {
      const bulge = Math.cos((yy / h) * Math.PI) * w * 0.06;
      const xx = t * w * 0.42 + bulge * t;
      if (yy === -h * 0.5) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }
  // latitudinal curves
  for (let i = -5; i <= 5; i++) {
    const t = i / 5;
    ctx.beginPath();
    for (let xx = -w * 0.5; xx <= w * 0.5; xx += 4) {
      const bulge = Math.cos((xx / w) * Math.PI) * h * 0.05;
      const yy = t * h * 0.42 + bulge * t * 0.5;
      if (xx === -w * 0.5) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }
  ctx.restore(); // unclip

  // ── outer landmark contour ──
  ctx.strokeStyle = mintBase;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.42, h * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();

  // brows
  drawCurve(ctx, [
    [-w * 0.25, -h * 0.13],
    [-w * 0.18, -h * 0.16],
    [-w * 0.08, -h * 0.14],
    [+w * 0.08, -h * 0.14],
    [+w * 0.18, -h * 0.16],
    [+w * 0.25, -h * 0.13],
  ], mintBase, 1.5);

  // eye contours
  drawCurve(ctx, [
    [-w * 0.22, -h * 0.04],
    [-w * 0.16, -h * 0.06],
    [-w * 0.08, -h * 0.04],
    [-w * 0.06, +h * 0.00],
    [-w * 0.14, +h * 0.01],
    [-w * 0.22, -h * 0.02],
  ], mintBase, 1.4);
  drawCurve(ctx, [
    [+w * 0.22, -h * 0.04],
    [+w * 0.16, -h * 0.06],
    [+w * 0.08, -h * 0.04],
    [+w * 0.06, +h * 0.00],
    [+w * 0.14, +h * 0.01],
    [+w * 0.22, -h * 0.02],
  ], mintBase, 1.4);

  // nose bridge
  ctx.strokeStyle = mintBase;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.07);
  ctx.lineTo(0, +h * 0.10);
  ctx.stroke();

  // lips contour
  drawCurve(ctx, [
    [-w * 0.15, +h * 0.22],
    [-w * 0.08, +h * 0.19],
    [+0,        +h * 0.21],
    [+w * 0.08, +h * 0.19],
    [+w * 0.15, +h * 0.22],
    [+w * 0.08, +h * 0.27],
    [+0,        +h * 0.28],
    [-w * 0.08, +h * 0.27],
    [-w * 0.15, +h * 0.22],
  ], mintBase, 1.5);

  // ── landmark dots ──
  ctx.fillStyle = `rgba(127, 217, 184, ${0.8 + Math.sin(phase * 4) * 0.15})`;
  const dots = [
    // brow line
    [-w * 0.25, -h * 0.13], [-w * 0.16, -h * 0.16], [-w * 0.07, -h * 0.14],
    [+w * 0.07, -h * 0.14], [+w * 0.16, -h * 0.16], [+w * 0.25, -h * 0.13],
    // eyes corners
    [-w * 0.22, -h * 0.03], [-w * 0.08, -h * 0.03],
    [+w * 0.08, -h * 0.03], [+w * 0.22, -h * 0.03],
    // nose
    [0, -h * 0.04], [0, +h * 0.04], [-w * 0.05, +h * 0.10], [+w * 0.05, +h * 0.10],
    // mouth corners + lip top/bottom
    [-w * 0.15, +h * 0.22], [+w * 0.15, +h * 0.22],
    [0, +h * 0.19], [0, +h * 0.28],
    // jaw
    [-w * 0.35, +h * 0.20], [+w * 0.35, +h * 0.20],
    [-w * 0.30, +h * 0.35], [+w * 0.30, +h * 0.35],
    [-w * 0.18, +h * 0.42], [+w * 0.18, +h * 0.42],
    [0, +h * 0.45],
    // forehead
    [-w * 0.30, -h * 0.30], [+w * 0.30, -h * 0.30],
    [-w * 0.18, -h * 0.38], [+w * 0.18, -h * 0.38],
    [0, -h * 0.40],
  ];
  for (const [dx, dy] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCurve(ctx, points, stroke, width) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i][0] + points[i + 1][0]) / 2;
    const yc = (points[i][1] + points[i + 1][1]) / 2;
    ctx.quadraticCurveTo(points[i][0], points[i][1], xc, yc);
  }
  ctx.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
  ctx.stroke();
}

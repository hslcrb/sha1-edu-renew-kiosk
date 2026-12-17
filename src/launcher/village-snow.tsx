import { useEffect, useRef, type RefObject } from 'react';

const SNOW_CLOCK = 'ax-hanbom:village-snow-seconds:v1';
const FULL_DRIFT_SECONDS = 75;
const FRAME_MS = 1000 / 30;

function savedSeconds() {
  try {
    const value = Number(sessionStorage.getItem(SNOW_CLOCK));
    if (Number.isFinite(value)) return Math.max(0, Math.min(FULL_DRIFT_SECONDS, value));
  } catch { /* Snow also works when storage is unavailable. */ }
  return 0;
}

function makeFlake() {
  const distance = Math.random();
  return {
    x: Math.random(),
    y: Math.random(),
    phase: Math.random() * Math.PI * 2,
    radius: 0.65 + distance * 1.45,
    alpha: 0.32 + distance * 0.42,
    speed: 13 + distance * 25,
    sway: 5 + distance * 12,
  };
}

export function VillageSnow({ sceneRef, paused=false }: { paused?:boolean; sceneRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const canvas = canvasRef.current;
    if (!scene || !canvas) return;
    let context: CanvasRenderingContext2D | null = null;
    try { context = canvas.getContext('2d'); } catch { /* Keep the static village when canvas is blocked. */ }
    const ctx = context;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Preserve a still snow cover for reduced motion; resuming snowfall grows it
    // from this level. A full drift no longer needs to invalidate scene styles.
    const stillSeconds = FULL_DRIFT_SECONDS * 0.6;
    let elapsed = Math.max(savedSeconds(), reduced.matches || !ctx ? stillSeconds : 0);
    let lastDepth = -1;
    const updateDrifts = () => {
      const depth = Math.floor(elapsed * 100 / FULL_DRIFT_SECONDS) / 100;
      if (depth !== lastDepth) {
        scene.style.setProperty('--snow-depth', String(depth));
        lastDepth = depth;
      }
    };

    updateDrifts();
    if (!ctx) return () => scene.style.removeProperty('--snow-depth');

    let frame = 0;
    let previous = 0;
    let flight = 0;
    let width = 0;
    let height = 0;
    let flakes: ReturnType<typeof makeFlake>[] = [];
    const color = getComputedStyle(canvas).color;

    const paint = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      for (const flake of flakes) {
        const y = (flake.y * (height + 8) + flight * flake.speed) % (height + 8) - 4;
        const wind = Math.sin(flight * 0.55 + flake.phase) * flake.sway;
        const x = flake.x * width + wind;
        const edge = Math.max(0, Math.min(1, (y + 2) / 16, (height - y) / 26));
        ctx.globalAlpha = flake.alpha * edge;
        ctx.beginPath();
        ctx.arc(x, y, flake.radius, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, 2560 / Math.max(1, width, height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(12, Math.min(64, Math.round(width * height / 20_000)));
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? makeFlake());
      paint();
    };

    function tick(now: number) {
      const dt = now - previous;
      if (dt >= FRAME_MS) {
        previous = now;
        flight += dt / 1000;
        elapsed = Math.min(FULL_DRIFT_SECONDS, elapsed + dt / 1000);
        updateDrifts();
        paint();
      }
      frame = requestAnimationFrame(tick);
    }

    function pause() {
      cancelAnimationFrame(frame);
      try { sessionStorage.setItem(SNOW_CLOCK, elapsed.toFixed(3)); }
      catch { /* Retain progress in memory for this visit. */ }
    }

    function syncPlayback() {
      cancelAnimationFrame(frame);
      elapsed = Math.max(elapsed, savedSeconds(), reduced.matches ? stillSeconds : 0);
      updateDrifts();
      if (paused || document.hidden || reduced.matches) {
        pause();
        return;
      }
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    syncPlayback();
    reduced.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', syncPlayback);
    return () => {
      pause();
      observer.disconnect();
      reduced.removeEventListener('change', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', syncPlayback);
      scene.style.removeProperty('--snow-depth');
    };
  }, [sceneRef,paused]);

  return <canvas ref={canvasRef} className="iris-village-snow" aria-hidden="true" />;
}

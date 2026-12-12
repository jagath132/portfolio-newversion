import { useEffect, useRef } from 'react';
import { publicLink } from '../data/schema';
import type { MediaSettings } from '../data/siteSettings';

export function Rings({ media, lazy = false }: { media: MediaSettings; lazy?: boolean }) {
  const poster = publicLink(media.poster, true) ?? '/media/metal-rings.jpg';
  const fallback = publicLink(media.fallbackVideo, true);
  const primary = publicLink(media.video, true) ?? fallback;
  const animated = media.mode === 'animated' && Boolean(primary);
  const scene = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = scene.current;
    const medium = video.current;
    const layer = canvas.current;
    if (!animated || !primary || !root || !medium || !layer) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const phone = window.matchMedia('(max-width: 720px)');
    let visible = false;
    let disposed = false;
    let renderer: ((source: HTMLVideoElement) => boolean) | null = null;
    let triedShader = false;
    let frame = 0;
    let startTimer = 0;
    let sourceTimer = 0;
    let lastTime = -1;

    const canPlay = () => visible && !reduced.matches && !document.hidden && !disposed;

    const show = (mode?: 'video' | 'shader') => {
      if (!mode) {
        delete root.dataset.mediaMode;
      } else if (root.dataset.mediaMode !== mode) {
        root.dataset.mediaMode = mode;
      }
    };

    const cancelFrame = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const draw = () => {
      frame = 0;
      if (!canPlay() || phone.matches || !renderer) return;
      if (medium.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && medium.currentTime !== lastTime) {
        lastTime = medium.currentTime;
        if (!renderer(medium)) {
          renderer = null;
          show('video');
          return;
        }
        show('shader');
      }
      frame = window.requestAnimationFrame(draw);
    };

    const onPlaying = () => {
      if (!canPlay()) return;
      window.clearTimeout(sourceTimer);
      if (frame) return;
      show('video');
      if (!media.webgl || phone.matches) return;
      if (renderer) {
        lastTime = -1;
        frame = window.requestAnimationFrame(draw);
        return;
      }
      if (triedShader) return;
      triedShader = true;
      void import('./ringRenderer').then(({ createRingRenderer }) => {
        if (disposed) return;
        const pixels = Math.min(root.clientWidth * Math.min(window.devicePixelRatio, 1.5), 680);
        layer.width = layer.height = Math.max(1, Math.round(pixels));
        renderer = createRingRenderer(layer);
        if (renderer && canPlay() && !phone.matches) frame = window.requestAnimationFrame(draw);
      }).catch(() => { /* Native video remains visible if WebGL setup fails. */ });
    };

    const tryFallback = () => {
      window.clearTimeout(sourceTimer);
      cancelFrame();
      show();
      if (!fallback || fallback === primary || medium.getAttribute('src') !== primary) return;
      medium.src = fallback;
      if (canPlay()) resume();
    };

    const resume = () => {
      if (!canPlay()) return;
      if (!medium.hasAttribute('src')) medium.src = primary;
      if (fallback && fallback !== primary && medium.getAttribute('src') === primary && medium.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        window.clearTimeout(sourceTimer);
        sourceTimer = window.setTimeout(() => {
          if (canPlay() && medium.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) tryFallback();
        }, 2800);
      }
      void medium.play().then(onPlaying).catch((error: unknown) => {
        if (!canPlay() || !(error instanceof DOMException)) return;
        if (error.name === 'NotSupportedError') tryFallback();
      });
    };

    const sync = () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(sourceTimer);
      cancelFrame();
      if (!canPlay()) {
        medium.pause();
        show();
        return;
      }
      startTimer = window.setTimeout(resume, medium.hasAttribute('src') ? 0 : 180);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      renderer = null;
      cancelFrame();
      if (canPlay() && medium.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) show('video');
      else show();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibility.observe(root);
    medium.addEventListener('playing', onPlaying);
    medium.addEventListener('error', tryFallback);
    layer.addEventListener('webglcontextlost', onContextLost);
    reduced.addEventListener('change', sync);
    phone.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);

    return () => {
      disposed = true;
      visibility.disconnect();
      medium.removeEventListener('playing', onPlaying);
      medium.removeEventListener('error', tryFallback);
      layer.removeEventListener('webglcontextlost', onContextLost);
      reduced.removeEventListener('change', sync);
      phone.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      window.clearTimeout(startTimer);
      window.clearTimeout(sourceTimer);
      cancelFrame();
      medium.pause();
      show();
      medium.removeAttribute('src');
      medium.load();
    };
  }, [animated, primary, fallback, media.webgl]);

  if (media.mode === 'off') return null;
  return (
    <div className="portfolio-rings" ref={scene} aria-hidden="true" style={{ opacity: media.opacity / 100 }}>
      <img className="rings-poster" src={poster} alt="" width={1600} height={900}
        fetchPriority={lazy ? 'auto' : 'high'} loading={lazy ? 'lazy' : 'eager'} />
      {animated && <>
        <video className="rings-video" ref={video} poster={poster} muted playsInline loop preload="metadata" crossOrigin={media.webgl ? 'anonymous' : undefined} tabIndex={-1} />
        <canvas className="rings-canvas" ref={canvas} />
      </>}
    </div>
  );
}

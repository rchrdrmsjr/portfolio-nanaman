'use client';

import { useEffect } from 'react';

/**
 * Tracks mouse position and applies a subtle parallax transform to the grid layer.
 * intensity = 1 keeps default movement, lower values reduce movement.
 */
export function useParallax(
  targetRef: React.RefObject<HTMLElement | null>,
  intensity = 1,
) {
  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    let raf = 0;

    const handleMove = (e: MouseEvent) => {
      const { innerWidth: W, innerHeight: H } = window;
      const nx = (e.clientX / W - 0.5) * 2;
      const ny = (e.clientY / H - 0.5) * 2;

      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const bgEl = el.querySelector<HTMLElement>('[data-parallax="bg"]');
        if (bgEl) {
          bgEl.style.transform = `translate(${nx * 8 * intensity}px, ${ny * 6 * intensity}px)`;
        }
      });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      cancelAnimationFrame(raf);
    };
  }, [targetRef, intensity]);
}

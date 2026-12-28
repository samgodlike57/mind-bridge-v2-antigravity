import { useEffect, useRef } from "react";
import type { CalmingPalette } from "@/lib/guest-data";

interface AmbientCosmosProps {
  palette: CalmingPalette;
  isDark: boolean;
  calmMotion: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  tintIndex: number;
}

const PALETTE_DOT_RGB: Record<CalmingPalette, { light: [string, string]; dark: [string, string] }> =
  {
    sage: {
      light: ["48, 128, 108", "124, 110, 178"],
      dark: ["114, 214, 184", "174, 158, 240"],
    },
    ocean: {
      light: ["54, 116, 154", "96, 134, 176"],
      dark: ["120, 196, 238", "158, 182, 240"],
    },
    oat: {
      light: ["138, 112, 72", "84, 126, 98"],
      dark: ["226, 192, 134", "146, 206, 166"],
    },
  };

export function AmbientCosmosCanvas({ palette, isDark, calmMotion }: AmbientCosmosProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer =
      typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    const reduced = calmMotion || prefersReduced;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isCompact = width <= 1020 || isCoarsePointer;
    let dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1 : 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isCompact = width <= 1020 || isCoarsePointer;
      dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1 : 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const maxParticles = isCompact ? 14 : 46;
    const count = reduced
      ? isCompact
        ? 10
        : 20
      : Math.min(maxParticles, Math.max(12, Math.floor((width * height) / 28000)));
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.22 - 0.05,
      radius: 1.2 + Math.random() * 2.1,
      alpha: 0.22 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      tintIndex: i % 3 === 0 ? 1 : 0,
    }));

    const pointer = { x: width * 0.5, y: height * 0.3, active: false };
    const ripples: { x: number; y: number; r: number; alpha: number }[] = [];

    const onPointerMove = (e: PointerEvent) => {
      if (isCompact) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reduced || isCompact) return;
      ripples.push({ x: e.clientX, y: e.clientY, r: 8, alpha: 0.42 });
      if (ripples.length > 4) ripples.shift();
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    const colors = isDark ? PALETTE_DOT_RGB[palette].dark : PALETTE_DOT_RGB[palette].light;
    let rafId = 0;
    let lastDrawTime = 0;
    let scrollPauseUntil = 0;

    const onScroll = () => {
      if (isCompact) {
        scrollPauseUntil = performance.now() + 180;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const drawFrame = (timeMs: number) => {
      if (document.hidden) {
        if (!reduced) {
          rafId = window.requestAnimationFrame(drawFrame);
        }
        return;
      }

      const minStep = isCompact ? 50 : 32;
      if (!reduced && (timeMs - lastDrawTime < minStep || timeMs < scrollPauseUntil)) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }
      lastDrawTime = timeMs;

      ctx.clearRect(0, 0, width, height);

      // Soft cursor luminescence halo (desktop pointer only)
      if (pointer.active && !reduced && !isCompact) {
        const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 240);
        halo.addColorStop(0, `rgba(${colors[0]}, ${isDark ? 0.11 : 0.08})`);
        halo.addColorStop(0.55, `rgba(${colors[1]}, ${isDark ? 0.05 : 0.04})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 240, 0, Math.PI * 2);
        ctx.fill();
      }

      // Click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]!;
        rp.r += 3.2;
        rp.alpha *= 0.94;
        ctx.strokeStyle = `rgba(${colors[0]}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        if (rp.alpha < 0.02) ripples.splice(i, 1);
      }

      // Particles & neural-calm filaments
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (!reduced) {
          p.x += p.vx + Math.sin(timeMs * 0.0005 + p.phase) * 0.12;
          p.y += p.vy + Math.cos(timeMs * 0.0004 + p.phase) * 0.1;

          if (pointer.active && !isCompact) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 14 && dist < 170) {
              const pull = (1 - dist / 170) * 0.018;
              p.x += dx * pull;
              p.y += dy * pull;
            }
          }

          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
          if (p.y < -12) p.y = height + 12;
          if (p.y > height + 12) p.y = -12;
        }

        const rgb = colors[p.tintIndex] ?? colors[0];
        const pulse = reduced ? 1 : 0.78 + 0.22 * Math.sin(timeMs * 0.0016 + p.phase);
        const a = p.alpha * pulse * (isDark ? 0.85 : 0.62);

        ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        if (!reduced && !isCompact) {
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j]!;
            const dist = Math.hypot(p.x - q.x, p.y - q.y);
            if (dist < 118) {
              const lineAlpha = (1 - dist / 118) * (isDark ? 0.14 : 0.09);
              ctx.strokeStyle = `rgba(${colors[0]}, ${lineAlpha.toFixed(3)})`;
              ctx.lineWidth = 0.75;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (reduced) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [palette, isDark, calmMotion]);

  return <canvas ref={canvasRef} className="ambient-cosmos-canvas" aria-hidden="true" />;
}

import { Volume2, VolumeX, Waves } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CalmingPalette } from "@/lib/guest-data";

interface ResonanceOrbProps {
  palette: CalmingPalette;
  calmMotion: boolean;
  onPulse?: () => void;
}

type OrbPresetId = "stillness" | "breath-46" | "focus";

const ORB_PRESETS: Record<
  OrbPresetId,
  { label: string; speed: number; cadenceText: string; hz: number }
> = {
  stillness: {
    label: "Stillness",
    speed: 0.55,
    cadenceText: "DRIFT · 0.55×",
    hz: 432,
  },
  "breath-46": {
    label: "4–6 Calm",
    speed: 0.85,
    cadenceText: "INHALE 4S · EXHALE 6S",
    hz: 528,
  },
  focus: {
    label: "Steady",
    speed: 1.15,
    cadenceText: "COHERENCE · 1.15×",
    hz: 396,
  },
};

const PALETTE_ORB_COLORS: Record<CalmingPalette, { core: string; accent: string }> = {
  sage: { core: "54, 146, 122", accent: "139, 122, 204" },
  ocean: { core: "58, 134, 182", accent: "110, 152, 212" },
  oat: { core: "152, 122, 74", accent: "96, 148, 114" },
};

export function ResonanceOrb({ palette, calmMotion, onPulse }: ResonanceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [preset, setPreset] = useState<OrbPresetId>("breath-46");
  const [pulseCount, setPulseCount] = useState(0);
  const [audioOn, setAudioOn] = useState(false);

  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    rotY: 0.4,
    rotX: 0.22,
    velY: 0.004,
    velX: 0,
    ripple: 0,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (!audioOn) {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.exponentialRampToValueAtTime(
          0.0001,
          audioCtxRef.current.currentTime + 0.25,
        );
      }
      const timer = window.setTimeout(() => {
        try {
          oscRef.current?.stop();
          oscRef.current?.disconnect();
          void audioCtxRef.current?.close();
        } catch {
          // Ignore teardown errors
        }
        oscRef.current = null;
        gainRef.current = null;
        audioCtxRef.current = null;
      }, 280);
      return () => window.clearTimeout(timer);
    }

    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(ORB_PRESETS[preset].hz, ctx.currentTime);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(820, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 0.5);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audioCtxRef.current = ctx;
      oscRef.current = osc;
      gainRef.current = gain;
    } catch {
      setAudioOn(false);
    }

    return () => {
      try {
        oscRef.current?.stop();
        void audioCtxRef.current?.close();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [audioOn, preset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isCompact =
      window.innerWidth <= 1020 ||
      (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches);
    const size = 248;
    const dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1 : 1.5);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fibonacci 3D sphere lattice
    const total = isCompact ? 76 : 112;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const spherePoints = Array.from({ length: total }, (_, i) => {
      const y = 1 - (i / (total - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      return {
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        accent: i % 4 === 0,
      };
    });

    const colors = PALETTE_ORB_COLORS[palette];
    let rafId = 0;
    let lastRender = 0;

    const render = (now: number) => {
      if (document.hidden) {
        if (!calmMotion) rafId = window.requestAnimationFrame(render);
        return;
      }
      if (!calmMotion && isCompact && !dragRef.current.dragging && now - lastRender < 33) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastRender = now;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const st = dragRef.current;
      const presetCfg = ORB_PRESETS[preset];

      if (!calmMotion) {
        if (!st.dragging) {
          st.rotY += 0.0042 * presetCfg.speed + st.velY;
          st.rotX += st.velX;
          st.velY *= 0.94;
          st.velX *= 0.94;
        }
        if (st.ripple > 0.005) {
          st.ripple *= 0.94;
        } else {
          st.ripple = 0;
        }
      }

      // 4-6 breathing harmonic wave factor (0..1)
      const cyclePos = (now % 10000) / 10000;
      const breathWave = calmMotion
        ? 0.5
        : cyclePos < 0.4
          ? Math.sin((cyclePos / 0.4) * (Math.PI / 2))
          : Math.cos(((cyclePos - 0.4) / 0.6) * (Math.PI / 2));

      const baseRadius = 68 + breathWave * 11 + st.ripple * 10;

      // Ambient radial aura glow
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 114);
      aura.addColorStop(0, `rgba(${colors.core}, ${0.26 + breathWave * 0.1})`);
      aura.addColorStop(0.58, `rgba(${colors.accent}, ${0.14 + st.ripple * 0.15})`);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.fill();

      // Tilted orbital glass rings
      for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(st.rotY * (ringIdx === 0 ? 0.35 : -0.25) + ringIdx * 1.1);
        ctx.scale(1, 0.42 + ringIdx * 0.16);
        ctx.strokeStyle = `rgba(${ringIdx === 0 ? colors.core : colors.accent}, ${
          0.26 + breathWave * 0.12
        })`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(0, 0, baseRadius + 18 + ringIdx * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Click ripple ring
      if (st.ripple > 0.02) {
        ctx.strokeStyle = `rgba(${colors.core}, ${(st.ripple * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, baseRadius + (1 - st.ripple) * 44, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Project 3D points
      const cosY = Math.cos(st.rotY);
      const sinY = Math.sin(st.rotY);
      const cosX = Math.cos(st.rotX);
      const sinX = Math.sin(st.rotX);

      const projected = spherePoints.map((pt) => {
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.z * cosY + pt.x * sinY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + pt.y * sinX;
        const perspective = 240 / (240 - z2 * 70);
        return {
          sx: cx + x1 * baseRadius * perspective,
          sy: cy + y2 * baseRadius * perspective,
          z: z2,
          scale: perspective,
          accent: pt.accent,
        };
      });

      projected.sort((a, b) => a.z - b.z);

      for (const p of projected) {
        const depthAlpha = Math.max(0.16, Math.min(0.95, 0.45 + p.z * 0.5));
        const dotSize = Math.max(1.1, (1.75 + p.z * 1.1) * p.scale);
        const rgb = p.accent ? colors.accent : colors.core;
        ctx.fillStyle = `rgba(${rgb}, ${depthAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!calmMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    if (calmMotion) {
      render(0);
    } else {
      rafId = window.requestAnimationFrame(render);
    }

    return () => window.cancelAnimationFrame(rafId);
  }, [palette, calmMotion, preset]);

  function handleTriggerPulse() {
    dragRef.current.ripple = 1;
    setPulseCount((c) => c + 1);
    onPulse?.();
  }

  return (
    <div className="resonance-orb-shell glass-inset">
      <div className="resonance-orb-top">
        <span className="resonance-telemetry">
          <Waves size={12} /> {ORB_PRESETS[preset].cadenceText}
        </span>
        <button
          type="button"
          className={`orb-audio-pill${audioOn ? " active" : ""}`}
          onClick={() => setAudioOn((v) => !v)}
          aria-pressed={audioOn}
          title="Toggle gentle ambient harmonic hum"
        >
          {audioOn ? <Volume2 size={12} /> : <VolumeX size={12} />}
          <span>{ORB_PRESETS[preset].hz} Hz</span>
        </button>
      </div>

      <div className="resonance-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="resonance-orb-canvas"
          aria-label="Interactive 3D calm resonance sphere — drag to rotate or click to pulse"
          onPointerDown={(e) => {
            dragRef.current.dragging = true;
            dragRef.current.lastX = e.clientX;
            dragRef.current.lastY = e.clientY;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.dragging) return;
            const dx = e.clientX - dragRef.current.lastX;
            const dy = e.clientY - dragRef.current.lastY;
            dragRef.current.lastX = e.clientX;
            dragRef.current.lastY = e.clientY;
            dragRef.current.rotY += dx * 0.01;
            dragRef.current.rotX += dy * 0.01;
            dragRef.current.velY = dx * 0.0025;
            dragRef.current.velX = dy * 0.0025;
          }}
          onPointerUp={() => {
            dragRef.current.dragging = false;
          }}
          onClick={handleTriggerPulse}
        />
      </div>

      <div className="resonance-orb-footer">
        <div className="resonance-presets" role="group" aria-label="Choose orb resonance cadence">
          {(Object.keys(ORB_PRESETS) as OrbPresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`orb-preset-btn${preset === id ? " active" : ""}`}
              onClick={() => setPreset(id)}
            >
              {ORB_PRESETS[id].label}
            </button>
          ))}
        </div>
        <span className="resonance-hint">
          Drag sphere to orbit · Click to pulse{pulseCount > 0 ? ` (${pulseCount})` : ""}
        </span>
      </div>
    </div>
  );
}

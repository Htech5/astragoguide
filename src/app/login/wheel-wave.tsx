"use client";

import { useEffect, useRef } from "react";

/**
 * Latar gelombang: kisi roda yang naik turun mengikuti gelombang sinus dan berputar.
 * Menghormati prefers-reduced-motion dengan menggambar satu bingkai diam.
 */
export function WheelWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let width = 0;
    let height = 0;

    const SPACING = 62;
    const RADIUS = 16;
    const SPOKES = 6;

    function resize() {
      if (!canvas) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function drawWheel(x: number, y: number, scale: number, angle: number, alpha: number) {
      if (!ctx) return;
      const r = RADIUS * scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#8fc0f2";
      ctx.lineWidth = 1.4;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < SPOKES; i++) {
        const a = (i / SPOKES) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.stroke();
      }
      ctx.restore();
    }

    function render(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const t = time / 1000;
      const cols = Math.ceil(width / SPACING) + 2;
      const rows = Math.ceil(height / SPACING) + 2;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * SPACING - SPACING / 2;
          const baseY = row * SPACING - SPACING / 2;

          // Gelombang menjalar mendatar, tiap baris sedikit tertinggal fasenya.
          const phase = col * 0.5 + row * 0.22 - t * 1.4;
          const wave = Math.sin(phase);
          const y = baseY + wave * 26;
          const scale = 0.3 + (wave + 1) * 0.42;
          const alpha = 0.05 + ((wave + 1) / 2) ** 2 * 0.5;

          drawWheel(x, y, scale, t * 0.6 + col * 0.2, alpha);
        }
      }
    }

    function loop(time: number) {
      render(time);
      frame = requestAnimationFrame(loop);
    }

    resize();
    if (reduceMotion) {
      render(0);
    } else {
      frame = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

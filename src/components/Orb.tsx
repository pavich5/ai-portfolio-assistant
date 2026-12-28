"use client";

import { useEffect, useRef } from "react";

// Draw a luminous mesh of perturbed latitude rings, projecting each point
// onto the camera plane. No texture requests or animation dependencies.
function draw(canvas: HTMLCanvasElement, phase: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { sin, cos, PI } = Math;
  const scale = canvas.width / 360;
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  ctx.clearRect(-180, -122, 360, 244);
  ctx.globalCompositeOperation = "lighter";

  const hues = ["#87baff", "#9582ff", "#ac82ff", "#da91ff"] as const;
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 115);
  glow.addColorStop(0, "#4e2e9614");
  glow.addColorStop(0.74, "#7042ff28");
  glow.addColorStop(1, "#5d40f000");
  ctx.fillStyle = glow;
  ctx.fillRect(-120, -120, 240, 240);

  // Quasi-random points keep the outer haze stable between frames.
  for (let i = 1; i < 860; i++) {
    const a = i * 2.39996;
    const d = 70 + (51 * (sin(i * 5.17) + 1)) / 2;
    const r = 0.22 + (0.67 * (cos(i * 32) + 1)) / 2;
    ctx.fillStyle = hues[i % hues.length] ?? hues[0];
    ctx.globalAlpha = 0.1 + (0.27 * (1 + sin(i * 871 + phase))) / 2;
    ctx.fillRect(cos(a) * d * 1.22, sin(a) * d * 0.94, r, r);
  }
  for (let j = 0; j <= 110; j++) {
    const v = PI * (j / 110 - 0.5);
    const lat = sin(v);
    const w = cos(v);
    const row = Math.floor((1 - lat) * 1.99);
    const color = hues[3 - row] ?? hues[0];
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 0.42;
    ctx.beginPath();
    const points = Math.floor(80 + w * 90);
    for (let k = 0; k <= points; k++) {
      const t = (2 * PI * (k + (j % 2) / 2)) / points;
      const drift = 2.4 * v + 0.6 * sin(t * 2 + phase) + phase * 0.4;
      const radius =
        83 + 6 * w * sin(t * 3 + drift) + 3.8 * cos(6 * v - t + phase);
      const x = w * sin(t);
      const z = w * cos(t);
      const angle =
        0.7 * sin(2.8 * x + phase * 0.38 - 0.35) +
        0.42 * cos(3 * lat + phase) +
        0.18;
      const y = lat * cos(angle) - z * sin(angle);
      const depth = z * cos(angle) + lat * sin(angle);
      const px = radius * (x * 0.95 - y * 0.32);
      const py = radius * (x * 0.32 + y * 0.95);
      const brightness =
        (0.56 + 0.44 * depth) * (0.67 + 0.33 * cos(3 * t - phase + v));
      const dot = 0.56 + brightness * 0.84;
      ctx.globalAlpha = 0.24 + 0.74 * brightness;
      ctx.fillRect(px - dot / 2, py - dot / 2, dot, dot);
      ctx.lineTo(px, py);
    }
    ctx.globalAlpha = 0.09 + 0.16 * w;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

export function Orb() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    const start = performance.now();
    function paint(now: number) {
      if (!element || document.hidden) return;
      if (now - last > 55 || !last) {
        draw(
          element,
          motion.matches ? 0 : Math.min(now - start, 4800) * 0.00026,
        );
        last = now;
      }
      // A single short flourish, then the assistant rests.
      if (!motion.matches && now - start < 4800)
        frame = requestAnimationFrame(paint);
    }
    const resume = () => {
      cancelAnimationFrame(frame);
      last = 0;
      paint(performance.now());
    };
    resume();
    motion.addEventListener("change", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
  return (
    <div className="orb" aria-hidden="true">
      <canvas ref={canvas} width={900} height={610} />
    </div>
  );
}

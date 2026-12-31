import React, { useEffect, useRef } from 'react';
import type { Prefs } from './catalog';
import { player } from './WebampPlayer';

export function Saver({ prefs, exit }: { prefs: Prefs; exit: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext('2d')!;
    const w = (canvas.width = innerWidth),
      h = (canvas.height = innerHeight);
    let frame = 0,
      last = 0,
      x = w / 2,
      y = h / 2,
      dx = 1,
      dy = 0,
      hue = 0;
    const stars = Array.from({ length: 460 }, () => ({
      x: Math.random() * w - w / 2,
      y: Math.random() * h - h / 2,
      z: Math.random(),
    }));
    const bounce = (v: number, max: number) => max - Math.abs(max - (v % (max * 2)));
    const data = new Uint8Array(1024);
    function draw(t: number) {
      frame = requestAnimationFrame(draw);
      if (t - last < 30) return;
      last = t;
      const mode = prefs.saver;
      c.fillStyle = mode === 'Mystify' ? '#0001' : mode === '3D Pipes' ? '#00000002' : 'black';
      c.fillRect(0, 0, w, h);
      if (mode === 'Starfield') {
        for (const s of stars) {
          s.z -= 0.009;
          if (s.z < 0.02) s.z = 1;
          c.fillStyle = 'white';
          c.fillRect(w / 2 + s.x / s.z, h / 2 + s.y / s.z, 1 / s.z, 1 / s.z);
        }
      } else if (mode === 'Mystify') {
        c.beginPath();
        for (let i = 0; i < 5; i++) c.lineTo(bounce(t * (0.08 + i * 0.015), w), bounce(t * (0.11 + i * 0.013), h));
        c.closePath();
        c.strokeStyle = 'hsl(' + t / 30 + ' 95% 65%)';
        c.stroke();
      } else if (mode === '3D Pipes') {
        if (x < 20 || x > w - 20 || y < 20 || y > h - 20) {
          x = 30 + Math.random() * (w - 60);
          y = 30 + Math.random() * (h - 60);
          hue += 75;
        }
        if (Math.random() < 0.085) {
          const sign = Math.random() < 0.5 ? -1 : 1;
          [dx, dy] = [dy * sign, dx * sign];
        }
        const grad = c.createLinearGradient(x - dy * 10, y - dx * 10, x + dy * 10, y + dx * 10);
        [16, 85, 38, 10].forEach((v, i) => grad.addColorStop(i / 3, 'hsl(' + hue + ' 90% ' + v + '%)'));
        c.strokeStyle = grad;
        c.lineWidth = 20;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x, y);
        x += dx * 7;
        y += dy * 7;
        c.lineTo(x, y);
        c.stroke();
      } else if (mode === 'Spectrum') {
        const analyser = player.current?.media?.getAnalyser?.();
        analyser?.getByteFrequencyData(data);
        const count = 64;
        for (let i = 0; i < count; i++) {
          const value =
            data[Math.floor(Math.pow(i / count, 2) * Math.min(1024, analyser?.frequencyBinCount || 0))];
          c.fillStyle = 'hsl(' + (165 + i * 2) + ' 90% 60%)';
          c.fillRect((i * w) / count, h * 0.85, w / count - 2, -3 - (value * h) / 370);
        }
        c.fillStyle = 'white';
        c.font = '16px monospace';
        c.fillText(
          player.current?.getMediaStatus() === 'PLAYING' ? 'WINAMP  /  SPECTRUM' : 'Play a track in Winamp',
          18,
          h - 25,
        );
      } else {
        const text = prefs.marquee || 'Adrien 95';
        c.font = 'bold ' + Math.min(64, w / (text.length + 1)) + 'px Arial';
        const len = c.measureText(text).width;
        const a = mode === 'Marquee' ? w - ((t * 0.12) % (w + len)) : bounce(t * 0.135, Math.max(1, w - len - 10));
        const b = mode === 'Marquee' ? h / 2 : 70 + bounce(t * 0.093, Math.max(1, h - 90));
        for (let i = 7; i >= 0; i--) {
          c.fillStyle = i ? '#32309b' : '#93e8ff';
          c.fillText(text, a + i, b + i);
        }
      }
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [prefs]);
  return (
    <canvas
      ref={ref}
      className="fixed inset-0 z-[40000] bg-black cursor-none"
      onPointerDown={exit}
      onPointerMove={exit}
    />
  );
}

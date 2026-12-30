import { useEffect, useRef } from 'react';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  hue: 'brass' | 'jade' | 'ivory';
  phase: number;
}

export function AmbientBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const mouse = { x: width * 0.5, y: height * 0.35, tx: width * 0.5, ty: height * 0.35 };
    let scrollY = window.scrollY;
    let time = 0;

    const motes: Mote[] = [];
    const moteCount = Math.min(34, Math.max(18, Math.floor(width / 46)));
    const colors = {
      brass: '243, 192, 120',
      jade: '100, 196, 164',
      ivory: '245, 241, 232',
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    for (let i = 0; i < moteCount; i++) {
      const pick = i % 5 === 0 ? 'jade' : i % 3 === 0 ? 'ivory' : 'brass';
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.12 - Math.random() * 0.25,
        r: 1 + Math.random() * 1.9,
        alpha: 0.14 + Math.random() * 0.34,
        hue: pick,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
    };
    const onScroll = () => {
      scrollY = window.scrollY;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const draw = () => {
      time += 0.008;
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // Subtle harmonic acoustic ribbons drifting slowly across the canvas
      const waves = [
        { amp: 24, freq: 0.0024, yBase: height * 0.28, color: 'rgba(224, 145, 69, 0.06)', speed: 0.9, lw: 1.4 },
        { amp: 18, freq: 0.0031, yBase: height * 0.56, color: 'rgba(100, 196, 164, 0.055)', speed: -0.7, lw: 1.2 },
        { amp: 14, freq: 0.0042, yBase: height * 0.78, color: 'rgba(243, 192, 120, 0.04)', speed: 1.2, lw: 1.0 },
      ];

      const scrollShift = (scrollY * 0.06) % 120;
      const mouseInfluence = (mouse.y / Math.max(1, height) - 0.5) * 32;

      for (const w of waves) {
        ctx.beginPath();
        ctx.strokeStyle = w.color;
        ctx.lineWidth = w.lw;
        for (let x = 0; x <= width; x += 28) {
          const distToMouse = Math.abs(x - mouse.x);
          const localBoost = Math.exp(-(distToMouse * distToMouse) / (2 * 220 * 220));
          const y =
            w.yBase -
            scrollShift * 0.3 +
            Math.sin(x * w.freq + time * w.speed * 2.2) * (w.amp + localBoost * 16) +
            Math.sin(x * w.freq * 2.1 - time * w.speed) * (w.amp * 0.35) +
            mouseInfluence * 0.25;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Floating warm studio dust motes
      for (const m of motes) {
        m.x += m.vx + Math.sin(time + m.phase) * 0.14;
        m.y += m.vy;
        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const twinkle = 0.65 + 0.35 * Math.sin(time * 2.6 + m.phase);
        const dx = mouse.x - m.x;
        const dy = mouse.y - m.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const glowBoost = dist < 180 ? (1 - dist / 180) * 0.38 : 0;

        ctx.beginPath();
        ctx.fillStyle = `rgba(${colors[m.hue]}, ${Math.min(0.85, m.alpha * twinkle + glowBoost)})`;
        ctx.arc(m.x, m.y, m.r + glowBoost * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
    />
  );
}

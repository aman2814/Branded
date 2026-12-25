import { useEffect, useRef } from 'react';

type ParticleShape = 'rect' | 'circle' | 'star';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  shape: ParticleShape;
  rotation: number;
  vr: number;
  color: string;
  alpha: number;
  decay: number;
}

interface ConfettiCanvasProps {
  triggerKey: number;
}

const CUTE_PALETTE = [
  '#0F766E', // deep ocean teal
  '#14B8A6', // seafoam teal
  '#0284C7', // cerulean cobalt
  '#38BDF8', // crisp sky
  '#10B981', // emerald
  '#F59E0B', // champagne gold
  '#0F172A', // slate navy
];

const SHAPES: ParticleShape[] = ['rect', 'circle', 'star'];

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const ox = Math.cos(angle) * r;
    const oy = Math.sin(angle) * r;
    const nextAngle = angle + Math.PI / 4;
    const ix = Math.cos(nextAngle) * (r * 0.38);
    const iy = Math.sin(nextAngle) * (r * 0.38);
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

export function ConfettiCanvas({ triggerKey }: ConfettiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (triggerKey === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = width / 2;
    const originY = Math.min(height * 0.28, 260);
    const count = 64;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const spread = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const speed = 3.2 + Math.random() * 7;
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 4.0,
        size: 5 + Math.random() * 5,
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.22,
        color: CUTE_PALETTE[Math.floor(Math.random() * CUTE_PALETTE.length)],
        alpha: 1,
        decay: 0.01 + Math.random() * 0.008,
      };
    });

    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = 0;

      for (const p of particles) {
        if (p.alpha <= 0) continue;
        alive += 1;

        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.vx *= 0.985;
        p.rotation += p.vr;
        p.alpha = Math.max(0, p.alpha - p.decay);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'star') {
          drawStar(ctx, p.size * 0.85);
        } else {
          ctx.beginPath();
          ctx.roundRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6, 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (alive > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}

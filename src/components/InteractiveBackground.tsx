import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  color: string;
  alpha: number;
  phase: number;
  isStar: boolean;
}

const PARTICLE_COLORS = [
  '2, 132, 199',   // sky primary
  '234, 88, 12',   // warm orange spark
  '245, 158, 11',  // golden amber
  '16, 185, 129',  // mint emerald
];

/**
 * Interactive warm AI-storytelling ambient background.
 * Responds fluidly to mouse movement on desktop and touch/drag on mobile & tablets,
 * while staying lightweight on CPU and respecting prefers-reduced-motion.
 */
export function InteractiveBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skyHaloRef = useRef<HTMLDivElement | null>(null);
  const amberHaloRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const maybeCanvas = canvasRef.current;
    if (!maybeCanvas) return;
    const maybeCtx = maybeCanvas.getContext('2d');
    if (!maybeCtx) return;

    const canvas: HTMLCanvasElement = maybeCanvas;
    const ctx: CanvasRenderingContext2D = maybeCtx;

    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reduceMotionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      active: false,
      targetX: width * 0.5,
      targetY: height * 0.35,
      x: width * 0.5,
      y: height * 0.35,
      radius: Math.min(width, height) < 640 ? 135 : 190,
    };

    let particles: Particle[] = [];

    function buildParticles() {
      const area = width * height;
      const targetCount = Math.max(14, Math.min(34, Math.round(area / 42000)));
      particles = Array.from({ length: targetCount }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32,
        vy: (Math.random() - 0.5) * 0.28 - 0.06,
        baseRadius: i % 4 === 0 ? 2.8 + Math.random() * 1.6 : 1.7 + Math.random() * 1.8,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        alpha: 0.24 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
        isStar: i % 3 === 0,
      }));
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pointer.radius = width < 640 ? 135 : 195;
      if (!pointer.active) {
        pointer.targetX = width * 0.5;
        pointer.targetY = height * 0.35;
      }
      buildParticles();
    }

    function updatePointer(clientX: number, clientY: number) {
      pointer.active = true;
      pointer.targetX = clientX;
      pointer.targetY = clientY;
    }

    function handleMouseMove(e: MouseEvent) {
      updatePointer(e.clientX, e.clientY);
    }

    function handlePointerMove(e: PointerEvent) {
      updatePointer(e.clientX, e.clientY);
    }

    function handleTouchStart(e: TouchEvent) {
      const touch = e.touches[0];
      if (touch) {
        updatePointer(touch.clientX, touch.clientY);
      }
    }

    function handleTouchMove(e: TouchEvent) {
      const touch = e.touches[0];
      if (touch) {
        updatePointer(touch.clientX, touch.clientY);
      }
    }

    function handlePointerLeave() {
      pointer.active = false;
    }

    function drawFourPointStar(x: number, y: number, r: number, color: string, alpha: number) {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      const inner = r * 0.34;
      ctx.moveTo(0, -r * 1.45);
      ctx.quadraticCurveTo(inner * 0.6, -inner * 0.6, r * 1.45, 0);
      ctx.quadraticCurveTo(inner * 0.6, inner * 0.6, 0, r * 1.45);
      ctx.quadraticCurveTo(-inner * 0.6, inner * 0.6, -r * 1.45, 0);
      ctx.quadraticCurveTo(-inner * 0.6, -inner * 0.6, 0, -r * 1.45);
      ctx.closePath();
      ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
      ctx.fill();
      ctx.restore();
    }

    let rafId = 0;
    let time = 0;
    let isHidden = document.hidden;

    function renderFrame() {
      if (isHidden) return;

      time += 0.016;
      const ease = pointer.active ? 0.1 : 0.03;
      if (!pointer.active) {
        pointer.targetX = width * 0.5 + Math.cos(time * 0.35) * width * 0.14;
        pointer.targetY = height * 0.36 + Math.sin(time * 0.28) * height * 0.1;
      }
      pointer.x += (pointer.targetX - pointer.x) * ease;
      pointer.y += (pointer.targetY - pointer.y) * ease;

      // Update ambient CSS halo offsets gently without layout thrashing
      const normX = (pointer.x / Math.max(width, 1) - 0.5) * 44;
      const normY = (pointer.y / Math.max(height, 1) - 0.5) * 36;
      if (skyHaloRef.current) {
        skyHaloRef.current.style.transform = `translate3d(${normX.toFixed(1)}px, ${normY.toFixed(1)}px, 0)`;
      }
      if (amberHaloRef.current) {
        amberHaloRef.current.style.transform = `translate3d(${(-normX * 0.85).toFixed(1)}px, ${(-normY * 0.85).toFixed(1)}px, 0)`;
      }

      ctx.clearRect(0, 0, width, height);

      // Soft interactive pointer aura directly on canvas
      const glow = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        pointer.radius * 1.15,
      );
      glow.addColorStop(0, pointer.active ? 'rgba(251, 191, 36, 0.16)' : 'rgba(14, 165, 233, 0.09)');
      glow.addColorStop(0.5, pointer.active ? 'rgba(14, 165, 233, 0.08)' : 'rgba(251, 146, 60, 0.04)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, pointer.radius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Update and render luminous particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;

          // Gentle interactive magnetic swirl near cursor or finger
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 12 && dist < pointer.radius) {
            const pull = (1 - dist / pointer.radius) * (pointer.active ? 0.55 : 0.18);
            p.x += (dx / dist) * pull - (dy / dist) * pull * 0.35;
            p.y += (dy / dist) * pull + (dx / dist) * pull * 0.35;
          }

          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;
        }

        const twinkle = 0.72 + Math.sin(time * 1.9 + p.phase) * 0.28;
        const alpha = p.alpha * twinkle;

        if (p.isStar) {
          drawFourPointStar(p.x, p.y, p.baseRadius * 1.35, p.color, alpha);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.baseRadius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }

        // Delicate AI-constellation thread connecting particles near the pointer
        const distToPointer = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        if (distToPointer < pointer.radius * 0.92) {
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const pairDist = Math.hypot(p.x - q.x, p.y - q.y);
            if (pairDist < 120) {
              const lineAlpha =
                (1 - pairDist / 120) * (1 - distToPointer / pointer.radius) * 0.22;
              if (lineAlpha > 0.015) {
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.strokeStyle = `rgba(2, 132, 199, ${lineAlpha.toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.stroke();
              }
            }
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function handleVisibilityChange() {
      isHidden = document.hidden;
      if (!isHidden && !prefersReducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function handleMotionPreferenceChange(e: MediaQueryListEvent) {
      prefersReducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      renderFrame();
    }

    resize();
    renderFrame();

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handlePointerLeave, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reduceMotionQuery.addEventListener('change', handleMotionPreferenceChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handlePointerLeave);
      document.removeEventListener('mouseleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reduceMotionQuery.removeEventListener('change', handleMotionPreferenceChange);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Warm luminous parchment-to-sky base wash (replaces flat static white) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(1100px 680px at 88% 8%, rgba(254, 215, 170, 0.42) 0%, rgba(254, 215, 170, 0) 62%), radial-gradient(960px 620px at 10% 18%, rgba(186, 230, 253, 0.40) 0%, rgba(186, 230, 253, 0) 60%), radial-gradient(880px 580px at 50% 96%, rgba(167, 243, 208, 0.24) 0%, rgba(167, 243, 208, 0) 65%), linear-gradient(155deg, #FCF8F0 0%, #F6EFE2 48%, #EEF5FB 100%)',
        }}
      />

      {/* Interactive soft glowing halos */}
      <div
        ref={skyHaloRef}
        className="absolute -top-24 -left-24 w-[24rem] h-[24rem] sm:w-[36rem] sm:h-[36rem] rounded-full opacity-55 blur-3xl transition-transform duration-300 ease-out will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.26) 0%, rgba(14, 165, 233, 0.08) 52%, transparent 74%)',
        }}
      />
      <div
        ref={amberHaloRef}
        className="absolute -bottom-28 -right-24 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-60 blur-3xl transition-transform duration-300 ease-out will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(251, 146, 60, 0.25) 0%, rgba(245, 158, 11, 0.10) 50%, transparent 74%)',
        }}
      />

      {/* Interactive particles & AI constellation canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
    </div>
  );
}

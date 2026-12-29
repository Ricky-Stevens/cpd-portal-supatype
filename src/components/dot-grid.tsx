import { useEffect, useRef } from "react";
import { useStore } from "../store";

const DOT = 10;
const CELL = 20;
const REACH = 50;
const MIN_SPEED = 50;
const MAX_SPEED = 5000;
const SHOCK_RADIUS = 80;
const PUSH_MS = 400;

interface Dot {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  targetX: number;
  targetY: number;
  pushedAt: number;
}

function buildDots(width: number, height: number): Dot[] {
  const columns = Math.floor((width + CELL - DOT) / CELL);
  const rows = Math.floor((height + CELL - DOT) / CELL);
  const left = (width - (columns * CELL - (CELL - DOT))) / 2 + DOT / 2;
  const top = (height - (rows * CELL - (CELL - DOT))) / 2 + DOT / 2;
  return Array.from({ length: Math.max(0, columns * rows) }, (_, index) => ({
    homeX: left + (index % columns) * CELL,
    homeY: top + Math.floor(index / columns) * CELL,
    x: 0,
    y: 0,
    lastX: 0,
    lastY: 0,
    targetX: 0,
    targetY: 0,
    pushedAt: 0,
  }));
}

function push(dot: Dot, x: number, y: number) {
  dot.targetX = x;
  dot.targetY = y;
  dot.pushedAt = performance.now();
}

function step(dot: Dot, now: number): boolean {
  if (dot.pushedAt > 0 && now - dot.pushedAt > PUSH_MS) {
    dot.targetX = dot.targetY = dot.pushedAt = 0;
  }
  const [stiffness, damping] = dot.pushedAt > 0 ? [0.004, 0.12] : [0.001, 0.06];
  const speedX = (dot.x - dot.lastX) * (1 - damping) + (dot.targetX - dot.x) * stiffness;
  const speedY = (dot.y - dot.lastY) * (1 - damping) + (dot.targetY - dot.y) * stiffness;
  dot.lastX = dot.x;
  dot.lastY = dot.y;
  dot.x += speedX;
  dot.y += speedY;
  if (dot.pushedAt > 0 || Math.hypot(dot.x, dot.y) + Math.hypot(speedX, speedY) > 0.01) return true;
  dot.x = dot.y = dot.lastX = dot.lastY = 0;
  return false;
}

export function DotGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useStore((state) => state.theme);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new theme changes the CSS colours
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const styles = getComputedStyle(canvas);
    const base = styles.getPropertyValue("--dot");
    const active = styles.getPropertyValue("--dot-active");
    const pointer = { x: 0, y: 0, time: 0 };
    let dots: Dot[] = [];
    let frame = 0;

    const circle = (dot: Dot) => {
      const x = dot.homeX + dot.x;
      const y = dot.homeY + dot.y;
      context.moveTo(x + DOT / 2, y);
      context.arc(x, y, DOT / 2, 0, Math.PI * 2);
    };

    const draw = () => {
      const now = performance.now();
      const near: [Dot, number][] = [];
      let moving = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = base;
      context.beginPath();
      for (const dot of dots) {
        moving = step(dot, now) || moving;
        const distance = Math.hypot(dot.homeX - pointer.x, dot.homeY - pointer.y);
        if (distance <= REACH) near.push([dot, 1 - distance / REACH]);
        else circle(dot);
      }
      context.fill();
      for (const [dot, strength] of near) {
        context.fillStyle = `color-mix(in srgb, ${active} ${strength * 100}%, ${base})`;
        context.beginPath();
        circle(dot);
        context.fill();
      }
      frame = moving ? requestAnimationFrame(draw) : 0;
    };

    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.scale(ratio, ratio);
      dots = buildDots(width, height);
      wake();
    };

    const onMove = (event: MouseEvent) => {
      const now = performance.now();
      const elapsed = pointer.time ? now - pointer.time : 16;
      if (elapsed < 50 && pointer.time) return;
      let speedX = ((event.clientX - pointer.x) / elapsed) * 1000;
      let speedY = ((event.clientY - pointer.y) / elapsed) * 1000;
      const speed = Math.hypot(speedX, speedY);
      const limit = Math.min(1, MAX_SPEED / speed);
      speedX *= limit;
      speedY *= limit;
      Object.assign(pointer, { x: event.clientX, y: event.clientY, time: now });
      if (speed > MIN_SPEED) {
        for (const dot of dots) {
          const x = dot.homeX - pointer.x;
          const y = dot.homeY - pointer.y;
          if (Math.hypot(x, y) < REACH) {
            push(dot, (x + speedX * 0.005) * 0.3, (y + speedY * 0.005) * 0.3);
          }
        }
      }
      wake();
    };

    const onClick = (event: MouseEvent) => {
      for (const dot of dots) {
        const x = dot.homeX - event.clientX;
        const y = dot.homeY - event.clientY;
        const distance = Math.hypot(x, y);
        if (distance >= SHOCK_RADIUS) continue;
        const angle = Math.atan2(y, x) + (Math.random() - 0.5) * 1.8;
        const force = 75 * (1 - distance / SHOCK_RADIUS) * (0.6 + Math.random() * 0.8);
        push(dot, Math.cos(angle) * force, Math.sin(angle) * force);
      }
      wake();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      addEventListener("mousemove", onMove, { passive: true });
      addEventListener("click", onClick);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("mousemove", onMove);
      removeEventListener("click", onClick);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" />;
}

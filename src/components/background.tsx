import { useEffect, useRef } from "react";
import { useStore } from "../store";

const GAP = 34;
const LENGTH = 7;
const REACH = 240;
const REST = -Math.PI / 4;
const HALF_TURN = Math.PI;

interface Needle {
  x: number;
  y: number;
  angle: number;
  pull: number;
}

function buildNeedles(width: number, height: number): Needle[] {
  const columns = Math.ceil(width / GAP);
  const rows = Math.ceil(height / GAP);
  return Array.from({ length: columns * rows }, (_, index) => ({
    x: ((index % columns) + 0.5) * GAP,
    y: (Math.floor(index / columns) + 0.5) * GAP,
    angle: REST,
    pull: 0,
  }));
}

function turn(needle: Needle, pointer: { x: number; y: number }, share: number): boolean {
  const x = pointer.x - needle.x;
  const y = pointer.y - needle.y;
  const strength = Math.max(0, 1 - Math.hypot(x, y) / REACH);
  const target = strength > 0 ? Math.atan2(y, x) : REST;
  const distance = target - needle.angle;
  const shortest = distance - Math.round(distance / HALF_TURN) * HALF_TURN;
  needle.angle += shortest * share;
  needle.pull += (strength - needle.pull) * share;
  return Math.abs(shortest) > 0.01 || Math.abs(strength - needle.pull) > 0.01;
}

export function Background() {
  const ref = useRef<HTMLCanvasElement>(null);
  const theme = useStore((state) => state.theme);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new theme changes the CSS colours
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const styles = getComputedStyle(canvas);
    const far = styles.getPropertyValue("--color-needle");
    const near = styles.getPropertyValue("--color-needle-near");
    const pointer = { x: -REACH, y: -REACH };
    let needles: Needle[] = [];
    let frame = 0;
    let last = 0;

    const stroke = ({ x, y, angle, pull }: Needle) => {
      const half = (LENGTH * (1 + pull)) / 2;
      const [dx, dy] = [Math.cos(angle) * half, Math.sin(angle) * half];
      context.moveTo(x - dx, y - dy);
      context.lineTo(x + dx, y + dy);
    };

    const draw = (now: number) => {
      const share = 1 - Math.exp(-Math.min(now - last, 50) / 90);
      last = now;
      let isMoving = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.lineCap = "round";
      context.strokeStyle = far;
      context.beginPath();
      for (const needle of needles) {
        isMoving = turn(needle, pointer, share) || isMoving;
        stroke(needle);
      }
      context.stroke();
      context.strokeStyle = near;
      for (const needle of needles) {
        if (needle.pull < 0.02) continue;
        context.globalAlpha = needle.pull * 0.9;
        context.beginPath();
        stroke(needle);
        context.stroke();
      }
      context.globalAlpha = 1;
      frame = isMoving ? requestAnimationFrame(draw) : 0;
    };

    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const observer = new ResizeObserver(() => {
      const ratio = devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      context.scale(ratio, ratio);
      needles = buildNeedles(canvas.clientWidth, canvas.clientHeight);
      wake();
    });
    observer.observe(canvas);

    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      Object.assign(pointer, { x: event.clientX, y: event.clientY });
      wake();
    };
    const release = () => {
      Object.assign(pointer, { x: -REACH, y: -REACH });
      wake();
    };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      addEventListener("pointermove", follow, { passive: true });
      document.documentElement.addEventListener("pointerleave", release);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", release);
    };
  }, [theme]);

  return (
    <div aria-hidden="true" className="print:hidden">
      <div className="glow absolute inset-x-0 top-0 h-[34rem]" />
      <canvas
        ref={ref}
        className="pointer-events-none fixed inset-0 hidden h-full w-full pointer-fine:block"
      />
    </div>
  );
}

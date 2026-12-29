import { useEffect, useRef } from "react";
import { useStore } from "../store";

const GAP = 28;
const RADIUS = 1.5;
const REACH = 240;
const SHIFT = 0.28;
const SPRING = 0.008;
const DAMPING = 0.92;
const CALM = 0.965;
const WAVE_SPEED = 0.3;
const WAVE_WIDTH = 160;
const WAVE_LIFE = 4000;
const WAVE_SHIFT = 24;
const MAX_WAVES = 3;
const COLOURS = 24;
const FRAME = 1000 / 60;

interface Dot {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  light: number;
}

interface Wave {
  x: number;
  y: number;
  start: number;
}

function buildDots(width: number, height: number): Dot[] {
  const columns = Math.ceil(width / GAP) + 1;
  const rows = Math.ceil(height / GAP) + 1;
  return Array.from({ length: columns * rows }, (_, index) => ({
    homeX: (index % columns) * GAP,
    homeY: Math.floor(index / columns) * GAP,
    x: 0,
    y: 0,
    speedX: 0,
    speedY: 0,
    light: 0,
  }));
}

function buildPalette(styles: CSSStyleDeclaration): string[] {
  const [from, middle, to] = [0, 1, 2].map((step) =>
    styles.getPropertyValue(`--color-ramp-${step}`),
  );
  return Array.from({ length: COLOURS }, (_, index) => {
    const share = (index / (COLOURS - 1)) * 200;
    return share < 100
      ? `color-mix(in oklab, ${middle} ${share}%, ${from})`
      : `color-mix(in oklab, ${to} ${share - 100}%, ${middle})`;
  });
}

function lightCards(target: EventTarget | null, x: number, y: number) {
  const group = target instanceof Element ? target.closest("[data-glow]") : null;
  // The groups hold only HTML elements.
  const cards = [...(group?.children ?? [])] as HTMLElement[];
  const boxes = cards.map((card) => card.getBoundingClientRect());
  cards.forEach((card, index) => {
    card.style.setProperty("--x", `${x - (boxes[index]?.left ?? 0)}px`);
    card.style.setProperty("--y", `${y - (boxes[index]?.top ?? 0)}px`);
  });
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
    const base = styles.getPropertyValue("--color-grid");
    const palette = buildPalette(styles);
    const pointer = { x: 0, y: 0, isInside: false };
    const glow = { x: 0, y: 0, presence: 0 };
    let target: EventTarget | null = null;
    let dots: Dot[] = [];
    let waves: Wave[] = [];
    let frame = 0;
    let last = 0;

    const colourAt = (x: number, y: number) => {
      const share = (x / canvas.clientWidth) * 0.8 + (y / canvas.clientHeight) * 0.2;
      return palette[Math.round(Math.min(1, Math.max(0, share)) * (COLOURS - 1))] ?? base;
    };

    const move = (dot: Dot, now: number, step: number, ease: number): boolean => {
      let [x, y, light] = [0, 0, 0];
      if (pointer.isInside) {
        const fromX = dot.homeX - pointer.x;
        const fromY = dot.homeY - pointer.y;
        light = Math.max(0, 1 - Math.hypot(fromX, fromY) / REACH) ** 1.5;
        x = fromX * SHIFT * light;
        y = fromY * SHIFT * light;
      }
      for (const wave of waves) {
        const fromX = dot.homeX - wave.x;
        const fromY = dot.homeY - wave.y;
        const distance = Math.hypot(fromX, fromY) || 1;
        const age = now - wave.start;
        const crest = Math.max(0, 1 - Math.abs(distance - age * WAVE_SPEED) / WAVE_WIDTH);
        const force = crest ** 2 * (1 - age / WAVE_LIFE);
        light = Math.max(light, force);
        x += (fromX / distance) * force * WAVE_SHIFT;
        y += (fromY / distance) * force * WAVE_SHIFT;
      }
      const change = Math.abs(x - dot.x) + Math.abs(y - dot.y) + Math.abs(light - dot.light);
      const slow = DAMPING ** step;
      dot.speedX = (dot.speedX + (x - dot.x) * SPRING * step) * slow;
      dot.speedY = (dot.speedY + (y - dot.y) * SPRING * step) * slow;
      dot.x += dot.speedX * step;
      dot.y += dot.speedY * step;
      dot.light += (light - dot.light) * ease;
      return change + Math.abs(dot.speedX) + Math.abs(dot.speedY) > 0.05;
    };

    const drawHalo = () => {
      const { x, y, presence } = glow;
      const halo = context.createRadialGradient(x, y, 0, x, y, REACH * 1.6);
      const colour = colourAt(x, y);
      halo.addColorStop(0, colour);
      halo.addColorStop(1, `color-mix(in srgb, ${colour} 1%, transparent)`);
      context.globalAlpha = presence * 0.07;
      context.fillStyle = halo;
      context.fillRect(x - REACH * 1.6, y - REACH * 1.6, REACH * 3.2, REACH * 3.2);
      context.globalAlpha = 1;
    };

    const circle = (dot: Dot, radius: number) => {
      const x = dot.homeX + dot.x;
      const y = dot.homeY + dot.y;
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, Math.PI * 2);
    };

    const draw = (now: number) => {
      const step = Math.min(now - last, 40) / FRAME;
      const ease = 1 - CALM ** step;
      last = now;
      waves = waves.filter((wave) => now - wave.start < WAVE_LIFE);
      const change = (pointer.isInside ? 1 : 0) - glow.presence;
      const distance = Math.hypot(pointer.x - glow.x, pointer.y - glow.y);
      glow.presence += change * ease;
      glow.x += (pointer.x - glow.x) * ease;
      glow.y += (pointer.y - glow.y) * ease;
      if (distance > 0) lightCards(target, glow.x, glow.y);

      context.clearRect(0, 0, canvas.width, canvas.height);
      if (glow.presence > 0.01) drawHalo();
      let isMoving = waves.length > 0 || Math.abs(change) > 0.01 || distance > 0.5;
      context.fillStyle = base;
      context.beginPath();
      for (const dot of dots) {
        isMoving = move(dot, now, step, ease) || isMoving;
        circle(dot, RADIUS);
      }
      context.fill();
      for (const dot of dots) {
        if (dot.light < 0.02) continue;
        context.globalAlpha = dot.light * 0.85;
        context.fillStyle = colourAt(dot.homeX, dot.homeY);
        context.beginPath();
        circle(dot, RADIUS + dot.light * 1.7);
        context.fill();
      }
      context.globalAlpha = 1;
      frame = isMoving ? requestAnimationFrame(draw) : 0;
    };

    const wake = () => {
      if (frame) return;
      last = performance.now() - FRAME;
      frame = requestAnimationFrame(draw);
    };

    const addWave = (x: number, y: number) => {
      waves = [...waves.slice(1 - MAX_WAVES), { x, y, start: performance.now() }];
      wake();
    };

    const observer = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      context.scale(ratio, ratio);
      dots = buildDots(canvas.clientWidth, canvas.clientHeight);
      wake();
    });
    observer.observe(canvas);

    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const { clientX: x, clientY: y } = event;
      if (glow.presence < 0.01) Object.assign(glow, { x, y });
      Object.assign(pointer, { x, y, isInside: true });
      target = event.target;
      wake();
    };
    const release = () => {
      pointer.isInside = false;
      wake();
    };
    const onClick = (event: MouseEvent) => {
      if (event.detail > 0) addWave(event.clientX, event.clientY);
    };
    addEventListener("pointermove", follow, { passive: true });
    addEventListener("click", onClick);
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("pointermove", follow);
      removeEventListener("click", onClick);
      document.documentElement.removeEventListener("pointerleave", release);
    };
  }, [theme]);

  return (
    <div aria-hidden="true" className="print:hidden">
      <div className="glow absolute inset-x-0 top-0 h-[34rem]" />
      <canvas ref={ref} className="pointer-events-none fixed inset-0 h-full w-full" />
    </div>
  );
}

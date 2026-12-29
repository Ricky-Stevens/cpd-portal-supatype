import { useInView, useMotionValueEvent, useSpring } from "motion/react";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "../lib/hooks";

export function CountUp({ to, duration }: { to: number; duration: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const value = useSpring(0, { damping: 20 + 40 / duration, stiffness: 100 / duration });

  useMotionValueEvent(value, "change", (latest) => {
    if (ref.current) ref.current.textContent = latest.toFixed(0);
  });

  useEffect(() => {
    if (reduced) value.jump(to);
    else if (inView) value.set(to);
  }, [inView, reduced, to, value]);

  return <span ref={ref}>0</span>;
}

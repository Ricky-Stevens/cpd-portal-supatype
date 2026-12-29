import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "../lib/hooks";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+";

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

export function revealRanks(length: number, from: "start" | "center"): number[] {
  const middle = Math.floor(length / 2);
  const ranks: number[] = [];
  for (let rank = 0; rank < length; rank++) {
    const offset = rank % 2 === 0 ? rank / 2 : -(rank + 1) / 2;
    ranks[from === "start" ? rank : middle + offset] = rank;
  }
  return ranks;
}

interface DecryptedTextProps {
  text: string;
  from: "start" | "center";
  speed: number;
  className: string;
  encryptedClassName: string;
}

export function DecryptedText({
  text,
  from,
  speed,
  className,
  encryptedClassName,
}: DecryptedTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const ranks = useMemo(() => revealRanks(text.length, from), [text, from]);
  const [revealed, setRevealed] = useState(text.length);

  useEffect(() => {
    if (!ref.current || reduced) return;
    let timer: ReturnType<typeof setInterval>;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        let count = 0;
        timer = setInterval(() => {
          setRevealed(++count);
          if (count >= text.length) clearInterval(timer);
        }, speed);
      },
      { threshold: 0.1 },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [text, speed, reduced]);

  return (
    <span ref={ref} className="inline-block whitespace-pre-wrap">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((character, index) => {
          const isRevealed = (ranks[index] ?? 0) < revealed;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: the position identifies the character
            <span key={index} className={isRevealed ? className : encryptedClassName}>
              {isRevealed || character === " " ? character : randomGlyph()}
            </span>
          );
        })}
      </span>
    </span>
  );
}

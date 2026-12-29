export interface Point {
  x: number;
  y: number;
}

export interface DotLayout {
  height: number;
  radius: number;
  dots: Point[][];
  labels: (Point & { width: number; height: number })[];
}

const MAX_PITCH = 15;
const MIN_PITCH = 3;
const LABEL_HEIGHT = 44;
const MIN_ROW = 24;
const LONGEST_ROW = 0.4;

const steps = (count: number) => [...Array(count).keys()];

function largestPitch(fits: (pitch: number) => boolean): number {
  let pitch = MAX_PITCH;
  while (pitch > MIN_PITCH && !fits(pitch)) pitch -= 0.5;
  return pitch;
}

export function layoutColumns(sizes: number[], width: number, height: number): DotLayout {
  const column = width / sizes.length;
  const across = (pitch: number) => Math.max(1, Math.floor((column * 0.86) / pitch));
  const tallest = Math.max(1, ...sizes);
  const pitch = largestPitch(
    (size) => Math.ceil(tallest / across(size)) * size <= height - LABEL_HEIGHT,
  );
  const perLine = across(pitch);
  const plot = Math.ceil(tallest / perLine) * pitch;
  return {
    height: plot + LABEL_HEIGHT,
    radius: pitch * 0.38,
    dots: sizes.map((size, index) => {
      const left = index * column + (column - perLine * pitch) / 2;
      return steps(size).map((dot) => ({
        x: left + ((dot % perLine) + 0.5) * pitch,
        y: plot - (Math.floor(dot / perLine) + 0.5) * pitch,
      }));
    }),
    labels: sizes.map((_, index) => ({
      x: index * column,
      y: plot,
      width: column,
      height: LABEL_HEIGHT,
    })),
  };
}

export function layoutRows(
  sizes: number[],
  width: number,
  height: number,
  labelWidth: number,
): DotLayout {
  const perLine = (pitch: number) => Math.max(1, Math.floor((width - labelWidth) / pitch));
  const rowHeight = (size: number, pitch: number) =>
    Math.max(MIN_ROW, Math.ceil(size / perLine(pitch)) * pitch + 6);
  const longest = Math.max(1, ...sizes);
  const pitch = largestPitch((size) => rowHeight(longest, size) <= height * LONGEST_ROW);
  const dots: Point[][] = [];
  const labels: DotLayout["labels"] = [];
  let top = 0;
  for (const size of sizes) {
    const row = rowHeight(size, pitch);
    const lines = Math.ceil(size / perLine(pitch)) * pitch;
    dots.push(
      steps(size).map((dot) => ({
        x: labelWidth + ((dot % perLine(pitch)) + 0.5) * pitch,
        y: top + (row - lines) / 2 + (Math.floor(dot / perLine(pitch)) + 0.5) * pitch,
      })),
    );
    labels.push({ x: 0, y: top, width: labelWidth, height: row });
    top += row;
  }
  return { height: top, radius: pitch * 0.38, dots, labels };
}

export function nearest(dots: Point[], { x, y }: Point, reach: number): number {
  let best = -1;
  let shortest = reach;
  dots.forEach((dot, index) => {
    const distance = Math.hypot(dot.x - x, dot.y - y);
    if (distance < shortest) [best, shortest] = [index, distance];
  });
  return best;
}

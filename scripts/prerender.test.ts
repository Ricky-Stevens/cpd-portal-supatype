import { expect, test } from "bun:test";
import { toGoal } from "../src/data";
import { goalMeta } from "../src/site";
import { goalsSnapshot, renderPage } from "./prerender";

const template = await Bun.file(`${import.meta.dir}/../index.html`).text();

const hostile = toGoal({
  slug: "hostile",
  title: "</title><script>alert(1)</script>",
  description: '"><meta http-equiv="refresh" content="0"></noscript><img src=x onerror=alert(1)>',
  status: "open",
  tags: null,
  activities: [],
});

const html = renderPage(template, {
  meta: goalMeta(hostile),
  header: "<header>CPD</header>",
  preload: ["app-1.js", "geist-latin-1.woff2"],
  snapshot: goalsSnapshot([hostile]),
  canonical: true,
});

function count(selector: string): number {
  let matches = 0;
  new HTMLRewriter().on(selector, { element: () => void matches++ }).transform(html);
  return matches;
}

test("text from the database stays text", () => {
  expect(count("img")).toBe(0);
  expect(count("script")).toBe(2);
  expect(count("title")).toBe(1);
  expect(count("noscript")).toBe(1);
  expect(count('meta[http-equiv="refresh"]')).toBe(0);
});

test("the content security policy is the first element in the head", () => {
  expect(html).toMatch(/<head>\s*<meta http-equiv="Content-Security-Policy"/);
});

test("the page has its own title and canonical link", () => {
  expect(html).toContain("<title>&lt;/title&gt;&lt;script&gt;");
  expect(count('link[rel="canonical"][href$="/goal/hostile"]')).toBe(1);
});

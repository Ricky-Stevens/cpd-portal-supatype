import { expect, spyOn, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { toGoal } from "../src/data";
import { goalMeta } from "../src/site";
import { build, goalsSnapshot, renderPage } from "./prerender";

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

test("the build writes each page with the real header and no inline style", async () => {
  const goal = {
    slug: "my-goal",
    title: "My goal",
    description: "A test goal",
    status: "open",
    tags: null,
    activities: [{ id: "1", status: "completed", full_date: "2026-01-02" }],
  };
  const activity = {
    id: "1",
    title: "My activity",
    full_date: "2026-01-02",
    status: "completed",
    notes: "private note",
    tags: null,
    goal,
    format: null,
  };
  const plan = { ...activity, id: "2", title: "My plan", status: "upcoming" };
  const respond = async (input: string | URL | Request) => {
    const url = new URL(String(input), "https://portal.example");
    if (url.pathname.endsWith("/goal")) return Response.json([goal]);
    return Response.json(url.searchParams.get("offset") === "0" ? [activity, plan] : []);
  };
  const request = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(respond, { preconnect: fetch.preconnect }),
  );
  const dist = await mkdtemp(`${tmpdir()}/cpd-prerender-`);
  await Bun.write(`${dist}/index.html`, template);
  await Bun.write(`${dist}/assets/app-1.js`, "");
  await build(dist);
  request.mockRestore();

  const read = (file: string) => Bun.file(`${dist}/${file}`).text();
  const [home, timeline, detail, sitemap] = await Promise.all(
    ["index.html", "timeline.html", "goal/my-goal.html", "sitemap.xml"].map(read),
  );
  await rm(dist, { recursive: true });
  for (const page of [home, timeline, detail]) {
    expect(page).toContain(">CPD</span>");
    expect(page).not.toContain(" style=");
    expect(page).not.toContain("private note");
  }
  expect(timeline).toContain("02 Jan 2026: <span data-title>My activity</span>");
  expect(timeline).toContain("My plan</span> (), Planned");
  expect(detail).toContain("My activity");
  expect(sitemap).toContain("/goal/my-goal</loc>");
});

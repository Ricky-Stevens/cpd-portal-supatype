import { readdir } from "node:fs/promises";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { Header } from "../src/components/header";
import { type Activity, fetchAllActivities, fetchGoals, type Goal } from "../src/data";
import { formatDate, formatRange } from "../src/lib/dates";
import { statusLabels } from "../src/lib/status";
import { goalMeta, goalsMeta, type PageMeta, recordMeta, site, timelineMeta } from "../src/site";

const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

export interface Page {
  meta: PageMeta;
  header: string;
  preload: string[];
  snapshot: string;
  canonical: boolean;
}

const { escapeHTML } = Bun;

export function renderPage(template: string, page: Page): string {
  const { title, description, path } = page.meta;
  const content = (value: string) => ({
    element: (element: HTMLRewriterTypes.Element) => {
      element.setAttribute("content", value);
    },
  });
  const links = page.preload.map((file) =>
    file.endsWith(".js")
      ? `<link rel="modulepreload" href="/assets/${file}">`
      : `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin>`,
  );
  if (page.canonical) links.push(`<link rel="canonical" href="${escapeHTML(site.url + path)}">`);

  return new HTMLRewriter()
    .on("head", {
      element: (head) => {
        head.prepend(`<meta http-equiv="Content-Security-Policy" content="${POLICY}">`, {
          html: true,
        });
        head.append(links.join(""), { html: true });
      },
    })
    .on("title", {
      element: (element) => {
        element.setInnerContent(escapeHTML(title), { html: true });
      },
    })
    .on('meta[name="description"]', content(description))
    .on('meta[property="og:title"]', content(title))
    .on('meta[property="og:description"]', content(description))
    .on("#root", {
      element: (root) => {
        root.setInnerContent(page.header, { html: true });
        root.after(`<noscript>${page.snapshot}</noscript>`, { html: true });
      },
    })
    .transform(template);
}

const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

const heading = (title: string) => `<span data-title>${escapeHTML(title)}</span>`;

export const goalsSnapshot = (goals: Goal[]) =>
  `<h1>Goals</h1>${list(
    goals.map(
      (goal) =>
        `<a href="/goal/${escapeHTML(goal.slug)}">${heading(goal.title)}</a> (${statusLabels[goal.status]}) ${formatRange(goal.firstDate, goal.lastDate)}<p>${escapeHTML(goal.description)}</p>`,
    ),
  )}`;

const activityLine = (activity: Activity) =>
  `${formatDate(activity.full_date)}: ${heading(activity.title)} (${escapeHTML(activity.format?.name ?? "")})${activity.status === "completed" ? "" : `, ${statusLabels[activity.status]}`}`;

const timelineSnapshot = (activities: Activity[]) =>
  `<h1>Timeline</h1>${list(activities.map(activityLine))}`;

const recordSnapshot =
  '<h1>CPD record</h1><p>This page needs JavaScript. The <a href="/timeline">timeline</a> lists all activities.</p>';

const goalSnapshot = (goal: Goal, activities: Activity[]) =>
  `<h1>${heading(goal.title)}</h1><p>${escapeHTML(goal.description)}</p>${list(
    activities.filter((activity) => activity.goal?.slug === goal.slug).map(activityLine),
  )}`;

function renderHeader(path: string): string {
  const header = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <Router ssrPath={path}>
        <Header />
      </Router>
    </QueryClientProvider>,
  );
  return header.replaceAll(/ style="[^"]*"/g, "");
}

export async function build(dist: string) {
  const template = await Bun.file(`${dist}/index.html`).text();
  const [goals, activities, assets] = await Promise.all([
    fetchGoals(),
    fetchAllActivities(),
    readdir(`${dist}/assets`),
  ]);
  const preload = assets.filter((file) => /^(app-.*\.js|geist-latin-(?!ext).*)$/.test(file));

  const write = (file: string, meta: PageMeta, snapshot: string, canonical = true) =>
    Bun.write(
      `${dist}/${file}`,
      renderPage(template, { meta, header: renderHeader(meta.path), preload, snapshot, canonical }),
    );

  await write("index.html", goalsMeta, goalsSnapshot(goals), false);
  await write("timeline.html", timelineMeta, timelineSnapshot(activities));
  await write("record.html", recordMeta, recordSnapshot);
  for (const goal of goals) {
    await write(`goal/${goal.slug}.html`, goalMeta(goal), goalSnapshot(goal, activities));
  }

  const paths = ["/", "/timeline", "/record", ...goals.map((goal) => `/goal/${goal.slug}`)];
  const urls = paths.map((path) => `<url><loc>${escapeHTML(site.url + path)}</loc></url>`).join("");
  await Bun.write(
    `${dist}/sitemap.xml`,
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
  );
  await Bun.write(
    `${dist}/robots.txt`,
    `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`,
  );
  console.log(`Prerendered ${paths.length} pages`);
}

if (import.meta.main) await build("dist");

export const site = {
  owner: "Ricky Stevens",
  intro:
    "I'm Ricky Stevens. This is what I'm working on, what comes next and what I've found out so far.",
  url: new URL("https://www.ricky-stevens.com").origin,
  github: "https://github.com/Ricky-Stevens",
  linkedin: "https://www.linkedin.com/in/rickysstevens/",
};

const suffix = `CPD Portal — ${site.owner}`;

export interface PageMeta {
  title: string;
  description: string;
  path: string;
}

export const goalsMeta: PageMeta = {
  title: `Goals | ${suffix}`,
  description: site.intro,
  path: "/",
};

export const timelineMeta: PageMeta = {
  title: `Timeline | ${suffix}`,
  description: `What ${site.owner} worked on and found out, month by month.`,
  path: "/timeline",
};

export const statsMeta: PageMeta = {
  title: `Stats | ${suffix}`,
  description: `The CPD activities of ${site.owner} in numbers, and a report to print.`,
  path: "/stats",
};

export const notFoundMeta: PageMeta = {
  title: `Not found | ${suffix}`,
  description: goalsMeta.description,
  path: "/",
};

export function goalMeta(goal: { slug: string; title: string; description: string }): PageMeta {
  return {
    title: `${goal.title} | ${suffix}`,
    description: goal.description,
    path: `/goal/${goal.slug}`,
  };
}

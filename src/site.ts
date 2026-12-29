export const site = {
  owner: "Ricky Stevens",
  url: "https://www.ricky-stevens.com",
  github: "https://github.com/Ricky-Stevens",
  linkedin: "https://www.linkedin.com/in/rickysstevens/",
};

const suffix = `CPD Portal — ${site.owner}`;

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}

export const goalsMeta: PageMeta = {
  title: `Goals | ${suffix}`,
  description: `Professional development goals tracked by ${site.owner}.`,
  path: "/",
};

export const timelineMeta: PageMeta = {
  title: `Timeline | ${suffix}`,
  description: `Professional development activity timeline for ${site.owner}.`,
  path: "/timeline",
};

export const recordMeta: PageMeta = {
  title: `CPD record | ${suffix}`,
  description: `CPD record of ${site.owner}: dated activities, the goal of each one, what was learned and the source.`,
  path: "/record",
};

export const notFoundMeta: PageMeta = {
  title: `Not found | ${suffix}`,
  description: goalsMeta.description,
  path: "/",
  noindex: true,
};

export function goalMeta(goal: { slug: string; title: string; description: string }): PageMeta {
  return {
    title: `${goal.title} | ${suffix}`,
    description: goal.description,
    path: `/goal/${goal.slug}`,
  };
}

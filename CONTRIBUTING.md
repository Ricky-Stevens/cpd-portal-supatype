# Contributing

## Before you open a pull request

```bash
bun install
bun run generate
bun run lint && bun run typecheck && bun test
```

`bun run dev` needs a linked Supatype project. The checks above do not.

## Where to find things

| Path                    | Content                                          |
| ----------------------- | ------------------------------------------------ |
| `schema/index.ts`       | Tables, limits and access rules                  |
| `seeds/01-formats.ts`   | The activity types of a new portal               |
| `src/site.ts`           | Name, address, links and page titles             |
| `src/data.ts`           | Requests and data mapping                        |
| `src/pages/`            | Goals, one goal, timeline, stats and "not found" |
| `src/components/`       | Visual parts and effects                         |
| `scripts/prerender.tsx` | Static HTML and security policy                  |
| `scripts/check-live.ts` | Tests for a live site                            |

## Rules

- Do not add an inline script or an inline style. The content security policy blocks them.
- Do not add a file from another host. Put it in `public/` or `src/`.
- Put colours in `src/styles.css`. The dark theme changes the colour variables there.
- Give `create` and `update` only to the role `owner`. Keep `delete` set to `Private` on each model.
- Escape all database text that `scripts/prerender.tsx` writes.
- Do not commit `.env`, `.supatype/` or a database copy.
- Review a change in `.claude/skills/` as you review code. An AI client obeys that text.

## Report a security problem

Use "Report a vulnerability" on the Security page of this repository. Do not open a public issue.

# CPD Portal

A public site that shows what you work on, what comes next and what you found out, in a format for continuing professional development (CPD).
You edit the content through an AI client. The site has no admin pages, no login and no server code.

Live site: [www.ricky-stevens.com](https://www.ricky-stevens.com)

## Pages

| Page        | Content                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| `/`         | The goals: in progress, next and completed, with what you found out                                           |
| `/timeline` | What you worked on and found out, by month. The address holds the filters                                     |
| `/stats`    | The numbers for all years, one year or the last 12 months, and a CPD report as a PDF for the dates you select |

## How it works

```
AI client ── Supatype MCP (your Supatype login) ──► Postgres: goal, activity, activity_format
Visitor ──── static site ── GET /rest/v1 (public key, read only) ──► Postgres
```

- [Supatype](https://supatype.com) supplies the database, the access rules, the REST API, the MCP server and the hosting.
- `schema/index.ts` defines the tables, the limits and the access rules.
- The site is a React app that Vite builds. It reads live data, so an edit is visible after a reload.
- The build also writes one HTML file for each page. Link previews read this static text.
- The site asks search engines and AI crawlers to stay away. To let them in, change `public/robots.txt` and the `robots` tag in `index.html`.

## Make your own portal

You need [Bun](https://bun.sh) 1.3 or later, Node.js 24 and a Supatype account.

1. Fork this repository and run `bun install`.
2. Create a project in Supatype.
3. Run `bunx supatype login`, then `bunx supatype link`.
4. Open the project in Supatype Studio one time. The MCP server acts as this user.
5. Change your name, your address, your links and the introduction in `src/site.ts`.
6. Run `bun run deploy`. It pushes the schema, builds the site and publishes it.
7. Run `bun run check:live https://<project>.supatype.io`. Each line must show `pass`.
8. Run `bunx supatype logout`.

`scripts/import-legacy.ts` moved the data from the old portal. A new portal does not need it.

## Edit the content

Connect your AI client to the MCP server of the project:

```bash
claude mcp add --transport http cpd-portal https://<project>.supatype.io/mcp
```

Then ask in plain words: "Add yesterday's AWS webinar to my cloud goal."
The skill in `.claude/skills/cpd-portal` gives the client the rules for tags, notes and dates.

After you add a goal, or change, hide or delete a title or a goal description, run `bun run refresh`. It updates the static text.

## Commands

| Command                                         | Result                                                                                                               |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `bun run dev`                                   | Starts the site on your computer with the live data                                                                  |
| `bun run build`                                 | Builds the site. Use `bunx supatype build` to supply the project values                                              |
| `bun run generate`                              | Writes the database types from the schema                                                                            |
| `bun run lint`, `bun run typecheck`, `bun test` | Runs the checks                                                                                                      |
| `bun run deploy`                                | Pushes the schema and publishes the site                                                                             |
| `bun run refresh`                               | Publishes the site only                                                                                              |
| `bun run check:live <url> [id]...`              | Tests the access rules and the pages of a live site. Add the ids of hidden records to prove that they are not public |
| `bunx supatype deploy rollback`                 | Puts back the previous site                                                                                          |

## Security

- The public key is in the site. It can only read rows that are not hidden.
- Sign-up, file storage and open realtime channels are off.
- The public key can also read the query statistics and call the GraphQL function of the database. Supatype controls these two.
  The statistics hold no content, and the GraphQL function obeys the same access rules.
- Each page has a content security policy. The site loads nothing from other hosts.
- Hidden rows and the version history are not public.

**Protect your content from prompt injection.** A web page or a document can contain instructions for your AI client.

- Use a client that has no shell access for daily edits.
- Use the MCP server of the project, not the platform server. The platform server can change the schema and the site.
- Keep the tools `create_record`, `update_record` and `delete_record` on "ask".
- Run `bunx supatype logout` after each deploy.
- Set a spend limit in Supatype. The public API has no documented request limit.

## Backup and restore

Supatype keeps 100 versions of each record. You can restore a version in Studio.
A restore also restores the old `hidden` value, so it can make a hidden record public. Check `hidden` after each restore.
A deleted record loses its versions too, so set `hidden` to `true` and do not delete.

Make a full copy at regular times:

```bash
docker run --rm -e DSN postgres:18 sh -c 'pg_dump "$DSN" --schema=public --no-owner' > ~/cpd-backup-$(date +%F).sql
```

Run `export DSN=...` first. Do not put the file in this repository, because it contains the hidden rows.

## Rebuild on each edit

Supatype can start a GitHub workflow after each content change. This repository does not use that option.
It needs a deploy token in the secrets of a public repository.

## Licence

[MIT](LICENSE). The Geist fonts use the [SIL Open Font License](src/fonts/OFL.txt).

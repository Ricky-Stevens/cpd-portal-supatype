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
AI client ── app MCP (your user, role owner) ──► Postgres: goal, activity, activity_format
Visitor ──── static site ── GET /rest/v1 (public key, read only) ──► Postgres
```

- The site is proudly built with [Supatype](https://supatype.com). It supplies the database, the access rules, the REST API, the MCP server and the hosting.
- `schema/index.ts` defines the tables, the limits and the access rules.
- The site is a React app that Vite builds. It reads live data, so an edit is visible after a reload.
- The build also writes one HTML file for each page. Link previews read this static text.
- The site asks search engines and AI crawlers to stay away. To let them in, change `public/robots.txt` and the `robots` tag in `index.html`.

## Make your own portal

You need [Bun](https://bun.sh) 1.3 or later, Node.js 24 or later and a Supatype account.

1. Fork this repository and run `bun install`.
2. Create a project in Supatype.
3. Run `bunx supatype login`, then `bunx supatype link`.
4. Change your name, your address, your links and the introduction in `src/site.ts`. Replace `public/favicon.png`.
   If you have no domain, set `url` to `https://<project>.supatype.io`. The site sends each visitor to the address in `url`.
5. Run `bun run deploy`. It pushes the schema, builds the site and publishes it.
6. Run `bunx supatype seed --env production`. It adds the activity types in `seeds/01-formats.ts`, such as Book and Webinar.
   Each activity needs a type. Change the list first if you want other types.
7. In Supatype Studio, open **Authentication > Users** and create your user. Use a long, unique password.
8. In Studio, open **Database > SQL Runner** and run this statement with the email address of your user.
   It confirms the address and gives your user the role `owner`. Only this role can write.

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"role": "owner"}',
       email_confirmed_at = coalesce(email_confirmed_at, now())
   where email = 'you@example.com';
   ```

9. Run `bun run check:live https://<project>.supatype.io`. Each line must show `pass`.
10. Run `bunx supatype logout`.

### Use your own domain

1. Run `bunx supatype domains add www.example.com`. Add the DNS records that it shows.
2. When the domain is active, set `url` in `src/site.ts` to the new address and run `bun run refresh`.
3. If a firewall or a bot filter protects the domain, let `/mcp/v1`, `/auth/v1/` and `/.well-known/oauth-` through.
   Your AI client needs these addresses.

## Edit the content

Connect your AI client to the app MCP and sign in as your user. It also answers on a custom domain:

```bash
claude mcp add --transport http cpd-portal https://<project>.supatype.io/mcp/v1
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
- Only a signed-in user with the role `owner` can write. Sign-up, file storage and open realtime channels are off.
- The public key can also read the query statistics and call the GraphQL function of the database. Supatype controls these two.
  The statistics hold no content, and the GraphQL function obeys the same access rules.
- Each page has a content security policy. The site loads nothing from other hosts.
- Hidden rows and the version history are not public.

**Protect your content from prompt injection.** A web page or a document can contain instructions for your AI client.

- Use a client that has no shell access for daily edits.
- Use the app MCP (`/mcp/v1`), not the platform server. The platform server can change the schema and the site.
- Keep the create and update tools on "ask". The app MCP has no delete tool.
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

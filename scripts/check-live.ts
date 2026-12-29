import type { Goal } from "../src/data";
import { goalMeta, goalsMeta, statsMeta, timelineMeta } from "../src/site";

const [address, ...hiddenIds] = process.argv.slice(2);
if (!address) {
  throw new Error("Usage: bun run check:live https://<project>.supatype.io [hidden record id]...");
}
const base = address.replace(/\/$/, "");

const { anonKey } = await fetch(`${base}/supatype-env.json`).then((response) => response.json());
const nobody = "00000000-0000-0000-0000-000000000000";
const models = ["goal", "activity", "activity_format"];
let failures = 0;

function report(name: string, passed: boolean, detail: unknown = "") {
  if (!passed) failures++;
  console.log(`${passed ? "pass" : "FAIL"}  ${name}${passed ? "" : `  ${detail}`}`);
}

async function api(path: string, method = "GET", body?: unknown, headers = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { apikey: anonKey, "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, text, json: () => JSON.parse(text) };
}

async function isDenied(name: string, request: ReturnType<typeof api>) {
  const { status, text } = await request;
  report(name, status === 401 || status === 403, `${status} ${text.slice(0, 200)}`);
}

async function isOff(name: string, expected: number, request: ReturnType<typeof api>) {
  const { status, text } = await request;
  report(name, status === expected, `${status} ${text.slice(0, 200)}`);
}

for (const model of models) {
  const { status } = await api(`/rest/v1/${model}?select=id&limit=1`);
  report(`${model}: public read`, status === 200, status);
  await isDenied(`${model}: insert refused`, api(`/rest/v1/${model}`, "POST", {}));
  const row = `/rest/v1/${model}?id=eq.${nobody}`;
  await isDenied(`${model}: update refused`, api(row, "PATCH", { created_at: "2020-01-01" }));
  await isDenied(`${model}: delete refused`, api(row, "DELETE"));
  await isDenied(`${model}: history refused`, api(`/rest/v1/${model}_versions?limit=1`));
}

for (const model of ["goal", "activity"]) {
  const { text } = await api(`/rest/v1/${model}?select=id&hidden=is.true`);
  report(`${model}: no hidden row is readable`, text.trim() === "[]", text.slice(0, 200));
}

for (const id of hiddenIds) {
  const [goal, activity] = await Promise.all([
    api(`/rest/v1/goal?select=id&id=eq.${id}`),
    api(`/rest/v1/activity?select=id&id=eq.${id}`),
  ]);
  report(`${id}: not public`, goal.text === "[]" && activity.text === "[]");
}
const orphans = await api("/rest/v1/activity?select=id,goal(id)&goal=is.null");
report("activity: no row of a hidden goal is readable", orphans.text === "[]", orphans.text);

const functions = {
  list_versions: {},
  current_version: {},
  get_version: { version: "1" },
  diff_versions: { from_version: "1", to_version: "2" },
  restore_version: { version: 1 },
  restore_to_version: { version: "1" },
  create_draft: { data: {} },
  create_record: { record_id: undefined, data: {} },
  create_records: { record_id: undefined, data: [{}] },
  save_drafts: { record_id: undefined, record_ids: [nobody], data: {} },
  publish: {},
  unpublish: {},
  schedule_publish: { at: "2100-01-01" },
  unschedule_publish: {},
  increment: { model_table: "activity_format", deltas: { sort_order: 1 } },
};
for (const [name, values] of Object.entries(functions)) {
  const body = { model_table: "goal", record_id: nobody, ...values };
  const headers = { "Content-Profile": "supatype" };
  await isDenied(`function ${name} refused`, api(`/rest/v1/rpc/${name}`, "POST", body, headers));
}
await isOff(
  "topic schema closed",
  406,
  api("/rest/v1/", "GET", undefined, { "Accept-Profile": "topic" }),
);
await isOff("GraphQL off", 501, api("/graphql/v1", "POST", { query: "{ __typename }" }));
await isOff("storage off", 503, api("/storage/v1/bucket"));

await isDenied("app MCP needs a sign-in", api("/mcp/v1", "POST", {}));

const settings = (await api("/auth/v1/settings")).json();
report("sign-up off", settings.disable_signup === true, settings.disable_signup);

const socket = new WebSocket(
  `${base.replace("http", "ws")}/realtime/v1/websocket?apikey=${anonKey}`,
);
const broadcast = await new Promise<string>((resolve) => {
  const send = (message: object) => socket.send(JSON.stringify(message));
  socket.onopen = () => send({ type: "auth", token: anonKey });
  socket.onmessage = ({ data }) => {
    const { code, message } = JSON.parse(String(data));
    if (message === "authenticated") {
      send({ type: "subscribe", channel: "check", table: "check", changes: false, ref: "1" });
    } else if (message === "subscribed to check") {
      send({ type: "broadcast", channel: "check", event: "check", payload: {} });
    } else if (code) resolve(code);
  };
  setTimeout(() => resolve("no answer"), 10_000).unref();
});
socket.close();
report("realtime broadcast refused", broadcast === "send_denied", broadcast);

const goals = (await api("/rest/v1/goal?select=slug,title,description&order=created_at")).json();
const activities = (await api("/rest/v1/activity?select=title")).json();
const live = new Set(
  [...goals, ...activities].map((row: { title: string }) => Bun.escapeHTML(row.title)),
);

for (const meta of [goalsMeta, timelineMeta, statsMeta, ...goals.slice(0, 1).map(goalMeta)]) {
  const html = await fetch(base + meta.path).then((response) => response.text());
  const title = `<title>${Bun.escapeHTML(meta.title)}</title>`;
  const titles = [...html.matchAll(/<span data-title>(.*?)<\/span>/g)].map((match) => match[1]);
  const stale = titles.filter((text) => !live.has(text ?? ""));
  report(`${meta.path}: own title`, html.includes(title));
  report(`${meta.path}: content security policy`, html.includes("default-src 'none'"));
  report(`${meta.path}: static titles are current`, stale.length === 0, `run a refresh: ${stale}`);
}

const home = await fetch(base).then((response) => response.text());
const old = goals.filter((goal: Goal) => !home.includes(Bun.escapeHTML(goal.description)));
report(
  "static descriptions are current",
  old.length === 0,
  old.map((goal: Goal) => goal.slug),
);

if (failures > 0) process.exit(1);

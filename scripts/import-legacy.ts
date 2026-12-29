import { SQL, type TransactionSQL } from "bun";

interface Table {
  name: string;
  columns: string;
  legacy: string;
}

const tables: Table[] = [
  {
    name: "goal",
    columns: "id, slug, title, description, status, tags, created_at, updated_at",
    legacy: `select md5(id)::uuid as id, id as slug, title, description, status, tags,
      created_at, updated_at from cpd_portal.goals`,
  },
  {
    name: "activity_format",
    columns: "id, name, color, sort_order, created_at, updated_at",
    legacy: `select md5(id)::uuid as id, name, color, sort_order, created_at, updated_at
      from cpd_portal.activity_formats`,
  },
  {
    name: "activity",
    columns: `id, title, full_date, status, notes, "references", tags, goal_id, format_id,
      created_at, updated_at`,
    legacy: `select md5(id)::uuid as id, title, full_date, status, notes, "references", tags,
      md5(goal_id)::uuid as goal_id, md5(format_id)::uuid as format_id, created_at, updated_at
      from cpd_portal.activities`,
  },
];

async function readRows(tx: TransactionSQL, query: string): Promise<string> {
  const [row] = await tx.unsafe(
    `select coalesce(jsonb_agg(to_jsonb(r) order by r.id), '[]')::text as rows from (${query}) r`,
  );
  return row.rows;
}

export async function importAll(source: SQL, target: SQL): Promise<Record<string, number>> {
  const legacy = await source.begin(async (tx) => {
    await tx.unsafe("set transaction isolation level repeatable read, read only");
    await tx.unsafe("set local time zone 'UTC'");
    const rows = new Map<string, string>();
    for (const table of tables) rows.set(table.name, await readRows(tx, table.legacy));
    return rows;
  });

  return target.begin(async (tx) => {
    await tx.unsafe("set local time zone 'UTC'");
    const counts: Record<string, number> = {};
    for (const { name, columns } of tables) {
      const current = `select ${columns} from public.${name}`;
      if ((await readRows(tx, current)) !== "[]") throw new Error(`The table ${name} is not empty`);
      const rows = legacy.get(name) ?? "[]";
      await tx.unsafe(
        `insert into public.${name} (${columns})
         select ${columns} from jsonb_populate_recordset(null::public.${name}, $1::text::jsonb)`,
        [rows],
      );
      if ((await readRows(tx, current)) !== rows) {
        throw new Error(`The rows of ${name} are not equal to the source`);
      }
      counts[name] = JSON.parse(rows).length;
    }
    return counts;
  });
}

function connect(variable: string): SQL {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set`);
  return new SQL(url, { max: 1, prepare: false });
}

if (import.meta.main) {
  const source = connect("TEMP_SUPABASE_DSN");
  const target = connect("REMOTE_SUPATYPE_DSN");
  try {
    console.log("Imported and verified:", await importAll(source, target));
  } finally {
    await Promise.all([source.close(), target.close()]);
  }
}

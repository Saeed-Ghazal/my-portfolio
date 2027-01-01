// Copies everything the dashboard manages to this computer: the content, the
// messages and the uploaded images. Run `npm run backup` and sign in. README.md
// explains how to restore it. The copy holds visitors' messages, so it goes
// outside this repository, which is public.
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { BUCKET, project, run, signIn, supabase } from "./admin-session.mjs";

// Who the administrator is belongs to each project, so it is not copied.
const TABLES = [
  "profile",
  "projects",
  "certificates",
  "skills",
  "social_links",
  "messages",
];
const FOLDERS = ["profile", "projects", "certificates", "skills"];
const PAGE = 500;

async function readTable(table) {
  const rows = [];
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("id")
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(`Reading ${table} failed: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

async function listFiles(folder) {
  const names = [];
  for (;;) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list(folder, { limit: PAGE, offset: names.length });
    if (error) throw new Error(`Listing ${folder} failed: ${error.message}`);
    names.push(...data.map(({ name }) => `${folder}/${name}`));
    if (data.length < PAGE) return names;
  }
}

/**
 * One transaction that replaces the content of a database with the copy. The
 * rows are quoted with a random mark, so no text in them can end the quote.
 */
function restoreSql(tables, date) {
  const mark = `$backup_${randomBytes(12).toString("hex")}$`;
  const steps = Object.entries(tables).map(
    ([table, rows]) => `delete from public.${table};
insert into public.${table}
select * from jsonb_populate_recordset(null::public.${table}, ${mark}${JSON.stringify(rows, null, 1)}${mark}::jsonb);`,
  );
  return `-- Copy of the project ${project}, made on ${date}.
-- It REPLACES the content and the messages of the database it runs in.
begin;

${steps.join("\n\n")}

commit;
`;
}

await run(async () => {
  console.log(`Backup of the Supabase project ${project}`);
  await signIn();

  const tables = {};
  for (const table of TABLES) tables[table] = await readTable(table);
  if (tables.profile.length !== 1)
    throw new Error("The profile is missing, so this copy is not complete.");

  const date = new Date().toISOString();
  const target = path.join(
    homedir(),
    "my-portfolio-backups",
    `site-${project}-${date.slice(0, 19).replace(/[T:]/g, "-")}`,
  );
  await mkdir(path.join(target, "files"), { recursive: true });

  const files = (await Promise.all(FOLDERS.map(listFiles))).flat();
  for (const file of files) {
    const { data, error } = await supabase.storage.from(BUCKET).download(file);
    if (error) throw new Error(`${file} could not be read: ${error.message}`);
    await mkdir(path.join(target, "files", path.dirname(file)), {
      recursive: true,
    });
    await writeFile(
      path.join(target, "files", file),
      Buffer.from(await data.arrayBuffer()),
    );
  }

  // Paths with a leading slash are files that ship with the site.
  const used = [
    ...tables.profile.map((row) => row.avatar_path),
    ...tables.projects.map((row) => row.image_path),
    ...tables.certificates.map((row) => row.file_path),
    ...tables.skills.map((row) => row.logo_path),
  ].filter((file) => file && !file.startsWith("/"));
  const missing = used.filter((file) => !files.includes(file));

  // Written last, so a folder that has it is complete.
  await writeFile(path.join(target, "restore.sql"), restoreSql(tables, date));

  console.log("\nSaved:");
  for (const [table, rows] of Object.entries(tables))
    console.log(`  ${table}: ${rows.length}`);
  console.log(`  images: ${files.length}`);
  for (const file of missing)
    console.log(`  Attention: ${file} is used, but it is not in the storage.`);
  return `\nThe copy is in ${target}\nIt holds visitors' messages. Keep it private.`;
});

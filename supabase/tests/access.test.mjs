// Runs the migrations and the seed in an in-memory Postgres and tries what each
// kind of visitor may do. The few parts of Supabase they need are imitated in
// `supabaseParts`, so this does not replace a check against a real project.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const folder = new URL("../", import.meta.url);
const adminId = "00000000-0000-4000-8000-000000000001";
const otherId = "00000000-0000-4000-8000-000000000002";
const fileId = "11111111-1111-4111-8111-111111111111";

const supabaseParts = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as
    $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id), name text
  );
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated, service_role;
  grant all on storage.objects to anon, authenticated, service_role;

  -- The widest default a project can have, to show the migration narrows it.
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  insert into auth.users values ('${adminId}'), ('${otherId}');
`;

const visitor = { role: "anon", claims: null };
const stranger = {
  role: "authenticated",
  claims: { sub: otherId, aal: "aal2" },
};
const passwordOnly = {
  role: "authenticated",
  claims: { sub: adminId, aal: "aal1" },
};
const admin = { role: "authenticated", claims: { sub: adminId, aal: "aal2" } };

const outsiders = { visitor, stranger, passwordOnly };
const ordered = ["projects", "certificates", "skills", "social_links"];

const db = new PGlite();

/** Runs one statement as `user` and undoes it. */
async function as(user, sql) {
  await db.exec("begin");
  try {
    await db.query("select set_config('request.jwt.claims', $1, true)", [
      user.claims ? JSON.stringify(user.claims) : "",
    ]);
    await db.exec(`set local role ${user.role}`);
    const result = await db.query(sql);
    return { rows: result.rows, changed: result.affectedRows ?? 0 };
  } finally {
    await db.exec("rollback");
  }
}

const denied = { code: "42501" };

/** Either the right is missing (an error) or no row is in reach. */
async function changesNothing(user, sql) {
  try {
    assert.equal((await as(user, sql)).changed, 0, sql);
  } catch (error) {
    if (error.code !== denied.code) throw error;
  }
}

before(async () => {
  await db.exec(supabaseParts);
  for (const file of readdirSync(new URL("migrations/", folder)).sort())
    await db.exec(readFileSync(new URL(`migrations/${file}`, folder), "utf8"));
  await db.exec(readFileSync(new URL("seed.sql", folder), "utf8"));
  await db.exec(`
    insert into public.admins (user_id) values ('${adminId}');
    insert into public.projects (title, description, github_url, sort_order)
      values ('Draft', 'Draft', 'https://example.com', 99);
    insert into public.certificates (title, issuer, sort_order)
      values ('Draft', 'Draft', 99);
    insert into public.skills (name, group_label, icon, sort_order)
      values ('Draft', 'Draft', 'brain', 99);
    update public.social_links set is_active = false where platform = 'youtube';
    insert into public.messages (submission_id, name, email, body)
      values (gen_random_uuid(), 'Visitor', 'visitor@example.com', 'Hello');
    insert into public.contact_rate_limits values ('hash', now(), 1);
    insert into storage.objects (bucket_id, name)
      values ('portfolio-public', 'projects/${fileId}.webp');
  `);
});

after(() => db.close());

test("row level security is on for every table", async () => {
  const { rows } = await db.query(
    "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
  );
  assert.deepEqual(rows, []);
});

test("everybody but the full admin sees published content only", async () => {
  const expected = {
    projects: 6,
    certificates: 5,
    skills: 22,
    social_links: 3,
  };
  for (const [name, user] of Object.entries(outsiders)) {
    for (const table of ordered) {
      const { rows } = await as(user, `select * from public.${table}`);
      assert.equal(rows.length, expected[table], `${name} ${table}`);
    }
    const profile = await as(user, "select full_name from public.profile");
    assert.equal(profile.rows.length, 1);
  }
});

test("everybody but the full admin can change nothing", async () => {
  for (const user of Object.values(outsiders)) {
    await changesNothing(user, "update public.profile set full_name = 'x'");
    for (const table of ordered) {
      await changesNothing(user, `update public.${table} set sort_order = 1`);
      await changesNothing(user, `delete from public.${table}`);
    }
    await assert.rejects(
      as(
        user,
        "insert into public.projects (title, description, github_url, sort_order) values ('x', 'x', 'https://example.com', 1)",
      ),
      denied,
    );
  }
});

test("messages and rate limits stay closed", async () => {
  await assert.rejects(as(visitor, "select * from public.messages"), denied);
  for (const user of [stranger, passwordOnly]) {
    assert.equal(
      (await as(user, "select * from public.messages")).rows.length,
      0,
    );
    await changesNothing(user, "update public.messages set is_read = true");
    await changesNothing(user, "delete from public.messages");
  }
  for (const user of [visitor, stranger, passwordOnly, admin])
    await assert.rejects(
      as(user, "select * from public.contact_rate_limits"),
      denied,
    );
});

test("nobody can make themselves an admin", async () => {
  await assert.rejects(as(visitor, "select * from public.admins"), denied);
  assert.equal(
    (await as(stranger, "select * from public.admins")).rows.length,
    0,
  );
  // The sign-in flow reads this before the second factor.
  assert.equal(
    (await as(passwordOnly, "select * from public.admins")).rows.length,
    1,
  );
  for (const user of [visitor, stranger, passwordOnly, admin]) {
    await assert.rejects(
      as(user, `insert into public.admins (user_id) values ('${otherId}')`),
      denied,
    );
    await assert.rejects(as(user, "delete from public.admins"), denied);
  }
});

test("the admin with a second factor manages everything", async () => {
  for (const table of ordered) {
    const all = await as(admin, `select * from public.${table}`);
    const update = await as(
      admin,
      `update public.${table} set sort_order = sort_order + 1`,
    );
    assert.equal(update.changed, all.rows.length, table);
    const removal = await as(admin, `delete from public.${table}`);
    assert.equal(removal.changed, all.rows.length, table);
  }
  assert.equal(
    (await as(admin, "select * from public.projects")).rows.length,
    7,
  );
  assert.equal(
    (await as(admin, "update public.profile set bio = 'x'")).changed,
    1,
  );
  assert.equal(
    (await as(admin, "update public.messages set is_read = true")).changed,
    1,
  );
  assert.equal((await as(admin, "delete from public.messages")).changed, 1);
  // What a visitor wrote is not editable, and the profile is never removed.
  await assert.rejects(
    as(admin, "update public.messages set body = 'x'"),
    denied,
  );
  await assert.rejects(as(admin, "delete from public.profile"), denied);
});

test("only the full admin reaches the stored files", async () => {
  const upload = (name) =>
    `insert into storage.objects (bucket_id, name) values ('portfolio-public', '${name}')`;
  for (const user of Object.values(outsiders)) {
    assert.equal(
      (await as(user, "select * from storage.objects")).rows.length,
      0,
    );
    await changesNothing(user, "delete from storage.objects");
    await assert.rejects(as(user, upload(`projects/${fileId}.png`)), denied);
  }
  assert.equal(
    (await as(admin, "select * from storage.objects")).rows.length,
    1,
  );
  assert.equal((await as(admin, "delete from storage.objects")).changed, 1);
  assert.equal(
    (await as(admin, upload(`certificates/${fileId}.pdf`))).changed,
    1,
  );
  for (const name of [
    `projects/${fileId}.svg`,
    `projects/${fileId}.pdf`,
    "projects/photo.png",
    `other/${fileId}.png`,
  ])
    await assert.rejects(as(admin, upload(name)), denied, name);
});

test("the tables refuse bad content", async () => {
  const refused = { code: "23514" };
  const bad = [
    "update public.projects set github_url = 'http://example.com'",
    "update public.projects set github_url = 'javascript:alert(1)'",
    "update public.projects set demo_url = 'https://exa mple.com'",
    "update public.projects set image_path = '/images/../secret.png'",
    "update public.projects set image_path = 'https://example.com/a.png'",
    "update public.projects set image_position = 'url(x)'",
    "update public.projects set glow = 'red'",
    "update public.projects set is_published = true, image_path = null",
    "update public.certificates set issued_at = '2026-01-02', expiry_date = '2026-01-01'",
    `update public.certificates set is_published = true, file_path = 'certificates/${fileId}.pdf'`,
    "update public.skills set icon = 'brain', logo_path = '/images/skills/c.svg'",
    "update public.social_links set url = 'ftp://example.com'",
    "update public.social_links set platform = '<b>' where platform = 'github'",
    "insert into public.profile (singleton, full_name, professional_title, short_intro, statement, bio, contact_email) values (false, 'x', 'x', 'x', 'x', 'x', 'x@example.com')",
  ];
  for (const sql of bad)
    await assert.rejects(
      db.transaction((tx) => tx.query(sql)),
      refused,
      sql,
    );
  await assert.rejects(
    db.query(
      "insert into public.profile (full_name, professional_title, short_intro, statement, bio, contact_email) values ('x', 'x', 'x', 'x', 'x', 'x@example.com')",
    ),
    { code: "23505" },
  );
});

test("a change moves updated_at", async () => {
  const { rows } = await as(
    admin,
    "update public.projects set sort_order = sort_order returning updated_at > created_at as moved",
  );
  assert.ok(rows.every((row) => row.moved));
});

test("only the full admin sorts a list, and only as a whole", async () => {
  const { rows } = await db.query(
    "select id from public.projects order by sort_order",
  );
  const ids = rows.map((row) => row.id);
  const sort = (list, sorted) =>
    `select public.set_order('${list}', array[${sorted.map((id) => `'${id}'`)}]::uuid[])`;

  for (const user of Object.values(outsiders))
    await assert.rejects(as(user, sort("projects", ids)), denied);

  const turned = ids.toReversed();
  await db.exec("begin");
  await db.query("select set_config('request.jwt.claims', $1, true)", [
    JSON.stringify(admin.claims),
  ]);
  await db.exec("set local role authenticated");
  await db.query(sort("projects", turned));
  const after = await db.query(
    "select id, sort_order from public.projects order by sort_order",
  );
  await db.exec("rollback");
  assert.deepEqual(
    after.rows,
    turned.map((id, index) => ({ id, sort_order: index })),
  );

  const changed = { code: "P0001" };
  await assert.rejects(as(admin, sort("projects", ids.slice(1))), changed);
  await assert.rejects(as(admin, sort("projects", [...ids, ids[0]])), (error) =>
    ["P0001", "21000"].includes(error.code),
  );
  await assert.rejects(as(admin, sort("projects", [...ids, fileId])), changed);
  await assert.rejects(as(admin, sort("skills", ids)), changed);
  await assert.rejects(
    as(admin, "select public.set_order('projects', null)"),
    changed,
  );
  for (const list of ["admins", "profile", "messages"])
    await assert.rejects(as(admin, sort(list, ids)), { code: "22023" });
});

test("a site has one link, other sites have any number", async () => {
  const add = (...names) =>
    `insert into public.social_links (platform, label, url, sort_order) values ${names
      .map((name) => `('${name}', 'x', 'https://example.com', 9)`)
      .join(", ")}`;
  assert.equal(
    (await as(admin, add("whatsapp", "x", "other", "other"))).changed,
    4,
  );
  await assert.rejects(as(admin, add("github")), { code: "23505" });
  await assert.rejects(as(admin, add("x", "x")), { code: "23505" });
});

const server = { role: "service_role", claims: null };
const visitorHash = (digit) => `repeat('${digit}', 64)`;
const submission = (number) =>
  `22222222-2222-4222-8222-${String(number).padStart(12, "0")}`;
const receive = (number, visitor = visitorHash("a")) =>
  `select public.receive_message('${submission(number)}', 'Visitor', 'visitor@example.com', 'Hello', ${visitor}) as answer`;

/** Several messages in one transaction, which is undone at the end. */
async function receiving(work) {
  await db.exec("begin");
  try {
    await db.exec("delete from public.contact_rate_limits");
    await work({
      send: async (...message) => {
        await db.exec("set local role service_role");
        const { rows } = await db.query(receive(...message));
        await db.exec("reset role");
        return rows[0].answer;
      },
      query: async (sql) => (await db.query(sql)).rows,
    });
  } finally {
    await db.exec("rollback");
  }
}

test("only the server stores messages, and it can do nothing else", async () => {
  for (const user of [...Object.values(outsiders), admin])
    for (const sql of [
      receive(1),
      `select public.record_email('${submission(1)}', 'sent', null, null)`,
    ])
      await assert.rejects(as(user, sql), denied, sql);
  for (const table of ["messages", "admins", "contact_rate_limits", "profile"])
    for (const sql of [
      `select * from public.${table}`,
      `delete from public.${table}`,
    ])
      await assert.rejects(as(server, sql), denied, sql);
});

test("a message is stored once", () =>
  receiving(async ({ send, query }) => {
    assert.equal(await send(1), "stored");
    assert.equal(await send(1), "repeated");
    const rows = await query(
      `select name, body, is_read, email_status from public.messages where submission_id = '${submission(1)}'`,
    );
    assert.deepEqual(rows, [
      {
        name: "Visitor",
        body: "Hello",
        is_read: false,
        email_status: "pending",
      },
    ]);
  }));

test("a visitor sends 5 messages an hour", () =>
  receiving(async ({ send, query }) => {
    for (let i = 1; i <= 5; i += 1) assert.equal(await send(i), "stored");
    assert.equal(await send(6), "limited");
    // Trying the same message again is no new message.
    assert.equal(await send(5), "repeated");
    assert.equal(await send(7, visitorHash("b")), "stored");
    await query(
      "update public.contact_rate_limits set window_start = window_start - interval '61 minutes'",
    );
    assert.equal(await send(8), "stored");
  }));

test("the site takes 50 messages a day, and forgets older counts", () =>
  receiving(async ({ send, query }) => {
    await query(
      "insert into public.contact_rate_limits select md5(n::text), now() - interval '5 hours', 1 from generate_series(1, 49) n",
    );
    assert.equal(await send(1), "stored");
    assert.equal(await send(2, visitorHash("b")), "limited");
    await query(
      "update public.contact_rate_limits set window_start = window_start - interval '20 hours'",
    );
    assert.equal(await send(3, visitorHash("b")), "stored");
    const [{ count }] = await query(
      "select count(*)::int from public.contact_rate_limits",
    );
    // The two stored here. The 49 older ones are gone.
    assert.equal(count, 2);
  }));

test("a visitor's address is refused, only its hash is taken", () =>
  assert.rejects(as(server, receive(1, "'203.0.113.7'")), { code: "22023" }));

test("the result of an email is noted once", () =>
  receiving(async ({ send, query }) => {
    await send(1);
    for (const result of ["'failed', null, 'resend_500'", "'sent', 'x', null"])
      await query(`select public.record_email('${submission(1)}', ${result})`);
    const rows = await query(
      `select email_status, email_error_code from public.messages where submission_id = '${submission(1)}'`,
    );
    assert.deepEqual(rows, [
      { email_status: "failed", email_error_code: "resend_500" },
    ]);
  }));

// Proves on the real Supabase project that the admin's password alone opens
// nothing, by talking to it directly, without the site. Run it yourself with
// `npm run check:admin`: it asks for the password and a code, sends them to
// Supabase only, and neither shows nor saves them. It leaves nothing changed.
import { randomUUID } from "node:crypto";
import {
  BUCKET as bucket,
  enterCode,
  enterPassword,
  run,
  supabase,
} from "./admin-session.mjs";

const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

let failures = 0;
function report(name, passed, detail = "") {
  if (!passed) failures += 1;
  console.log(
    `${passed ? "  OK  " : " FAIL "} ${name}${passed ? "" : `  ${detail}`}`,
  );
}

/** Saves the title it already has, and tells how many rows that reached. */
async function saveProfile() {
  const { data: profile } = await supabase
    .from("profile")
    .select("professional_title")
    .single();
  const { data, error } = await supabase
    .from("profile")
    .update({ professional_title: profile.professional_title })
    .eq("singleton", true)
    .select("id");
  return { rows: data?.length ?? 0, error };
}

async function upload() {
  const path = `projects/${randomUUID()}.png`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, pixel, { contentType: "image/png" });
  return { path, error };
}

async function main() {
  const devices = await enterPassword();

  console.log("\nWith the password alone:");
  let save = await saveProfile();
  report("cannot change the profile", save.rows === 0, `${save.rows} rows`);

  const draft = await supabase
    .from("projects")
    .insert({
      title: "Check",
      description: "Check",
      github_url: "https://example.com",
      sort_order: 999,
    })
    .select("id");
  report(
    "cannot add a project",
    draft.error?.code === "42501",
    draft.error?.code,
  );
  // Only if the rules failed: take it out again.
  if (draft.data?.[0])
    await supabase.from("projects").delete().eq("id", draft.data[0].id);

  let file = await upload();
  report("cannot upload a file", Boolean(file.error));
  if (!file.error) await supabase.storage.from(bucket).remove([file.path]);

  const enrolled = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Check ${randomUUID()}`,
  });
  report("cannot connect another device", Boolean(enrolled.error));
  if (enrolled.data)
    await supabase.auth.mfa.unenroll({ factorId: enrolled.data.id });

  const removed = await supabase.auth.mfa.unenroll({ factorId: devices[0].id });
  report("cannot remove your device", Boolean(removed.error));
  if (!removed.error)
    throw new Error("Your device was removed. Connect it again at /admin.");

  await enterCode(devices);

  console.log("\nWith the code as well:");
  save = await saveProfile();
  report("can change the profile", save.rows === 1, save.error?.message);
  file = await upload();
  report("can upload a file", !file.error, file.error?.message);
  if (!file.error) {
    const gone = await supabase.storage.from(bucket).remove([file.path]);
    report("can delete it", gone.data?.length === 1, gone.error?.message);
  }
}

await run(async () => {
  await main();
  if (failures) throw new Error(`${failures} checks failed.`);
  return "\nAll checks passed.";
});

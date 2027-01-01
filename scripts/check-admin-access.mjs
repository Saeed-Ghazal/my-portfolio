// Proves on the real Supabase project that the admin's password alone opens
// nothing, by talking to it directly, without the site. Run it yourself with
// `npm run check:admin`: it asks for the password and a code, sends them to
// Supabase only, and neither shows nor saves them. It leaves nothing changed.
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error("The two Supabase settings are missing in .env.local.");
  process.exit(1);
}

const bucket = "portfolio-public";
const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const input = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: process.stdin.isTTY,
});
// While an answer is hidden, only its question is written.
let hiddenQuestion = "";
const write = input._writeToOutput.bind(input);
input._writeToOutput = (text) => {
  if (!hiddenQuestion) write(text);
  else if (text.startsWith(hiddenQuestion)) write(hiddenQuestion);
};

function ask(question, { hide = false } = {}) {
  return new Promise((resolve) => {
    hiddenQuestion = hide ? question : "";
    input.question(question, (answer) => {
      hiddenQuestion = "";
      if (hide) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

let failures = 0;
function report(name, passed, detail = "") {
  if (!passed) failures += 1;
  console.log(
    `${passed ? "  OK  " : " FAIL "} ${name}${passed ? "" : `  ${detail}`}`,
  );
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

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
  const email = await ask("Admin email: ");
  const password = await ask("Password (stays hidden): ", { hide: true });
  const { data: session, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(`The sign-in was refused: ${error.message}`);

  const devices = (session.user.factors ?? []).filter(
    (factor) => factor.status === "verified",
  );
  if (devices.length === 0) throw new Error("No device is connected yet.");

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

  const code = (await ask("6-digit code from the app: ")).replace(/\s/g, "");
  let verified = false;
  for (const device of devices) {
    const attempt = await supabase.auth.mfa.challengeAndVerify({
      factorId: device.id,
      code,
    });
    verified ||= !attempt.error;
    if (verified) break;
  }
  if (!verified) throw new Error("The code was not accepted. Run this again.");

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

try {
  await main();
  console.log(
    failures ? `\n${failures} checks failed.` : "\nAll checks passed.",
  );
} catch (error) {
  failures += 1;
  console.error(`\n${error.message}`);
} finally {
  // This session only, so the browser stays signed in.
  await supabase.auth.signOut({ scope: "local" });
  input.close();
  process.exitCode = failures ? 1 : 0;
}

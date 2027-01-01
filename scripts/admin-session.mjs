// Signs the owner in from the terminal, for the scripts beside this file. The
// password and the code go to Supabase only, and are neither shown nor saved.
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

// The live project by default, and the test project with `-- --test`.
const isTest = process.argv.includes("--test");
const settings = isTest ? ".env.local" : ".env.live";
try {
  process.loadEnvFile(
    fileURLToPath(new URL(`../${settings}`, import.meta.url)),
  );
} catch {
  console.error(`The file ${settings} is missing. README.md explains it.`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error(`The two public Supabase settings are missing in ${settings}.`);
  process.exit(1);
}

export const BUCKET = "portfolio-public";
export const project = new URL(url).hostname.split(".")[0];
console.log(`The ${isTest ? "TEST" : "LIVE"} project, ${project}\n`);
export const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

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

/** The first step. Returns the connected devices. */
export async function enterPassword() {
  const email = await ask("Admin email: ");
  const password = await ask("Password (stays hidden): ", { hide: true });
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(`The sign-in was refused: ${error.message}`);
  const devices = (data.user.factors ?? []).filter(
    (factor) => factor.status === "verified",
  );
  if (devices.length === 0) throw new Error("No device is connected yet.");
  return devices;
}

/** The second step, with a code from any of the devices. */
export async function enterCode(devices) {
  const code = (await ask("6-digit code from the app: ")).replace(/\s/g, "");
  for (const device of devices) {
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: device.id,
      code,
    });
    if (!error) return;
  }
  throw new Error("The code was not accepted. Run this again.");
}

/** Both steps, and the check that this user is the administrator. */
export async function signIn() {
  await enterCode(await enterPassword());
  const { data } = await supabase.from("admins").select("user_id");
  if (data?.length !== 1) throw new Error("This user is not the admin.");
}

/** Runs a script and always ends its session. `main` returns a last line. */
export async function run(main) {
  try {
    console.log(await main());
  } catch (error) {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  } finally {
    // This session only, so the browser stays signed in.
    await supabase.auth.signOut({ scope: "local" });
    input.close();
  }
}

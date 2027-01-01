// Puts the images of a backup into the project that .env.local names:
// `npm run restore:files -- "C:\path\to\the\backup"`. It adds what is missing and
// changes nothing that is there. The content itself comes from restore.sql.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { BUCKET, project, run, signIn, supabase } from "./admin-session.mjs";

const TYPES = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

await run(async () => {
  const backup = process.argv[2];
  if (!backup) throw new Error("Name the folder of the backup.");
  const root = path.join(backup, "files");
  const files = (await readdir(root, { recursive: true }))
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => TYPES[path.extname(file)]);

  console.log(`${files.length} images go to the Supabase project ${project}`);
  await signIn();

  let added = 0;
  for (const file of files) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(file, await readFile(path.join(root, file)), {
        contentType: TYPES[path.extname(file)],
        cacheControl: "31536000",
      });
    if (!error) added += 1;
    else if (error.statusCode !== "409")
      throw new Error(`${file} was not stored: ${error.message}`);
  }
  return `\nAdded ${added}. Already there: ${files.length - added}.`;
});

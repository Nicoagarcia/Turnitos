import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcryptjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const envPath = path.join(repoRoot, ".env");
const envExamplePath = path.join(repoRoot, ".env.example");

if (!existsSync(envPath)) {
  if (!existsSync(envExamplePath)) {
    console.error("No .env.example found. Cannot initialize .env.");
    process.exit(1);
  }
  copyFileSync(envExamplePath, envPath);
  console.log("Created .env from .env.example");
}

const rl = createInterface({ input: stdin, output: stdout });

const hidden = async (prompt: string): Promise<string> => {
  stdout.write(prompt);
  return new Promise((resolve) => {
    const onData = (char: Buffer) => {
      const s = char.toString("utf8");
      if (s === "\n" || s === "\r" || s === "\r\n" || s === "") {
        stdin.removeListener("data", onData);
        stdin.setRawMode?.(false);
        stdin.pause();
        stdout.write("\n");
        resolve(buffer);
      } else if (s === "") {
        process.exit(130);
      } else {
        buffer += s;
      }
    };
    let buffer = "";
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
  });
};

const setKey = (content: string, key: string, value: string): string => {
  const line = `${key}=${value}`;
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (regex.test(content)) return content.replace(regex, line);
  return content.trimEnd() + "\n" + line + "\n";
};

let env = readFileSync(envPath, "utf8");

const hasSessionSecret = /^SESSION_SECRET=.+$/m.test(env);
if (hasSessionSecret) {
  const answer = (await rl.question("SESSION_SECRET already set. Regenerate? (y/N) ")).trim().toLowerCase();
  if (answer === "y" || answer === "yes") {
    env = setKey(env, "SESSION_SECRET", randomBytes(32).toString("hex"));
    console.log("SESSION_SECRET regenerated.");
  }
} else {
  env = setKey(env, "SESSION_SECRET", randomBytes(32).toString("hex"));
  console.log("SESSION_SECRET generated.");
}

const hasAdminHash = /^SUPER_ADMIN_PASSWORD_HASH=.+$/m.test(env);
let setAdmin = !hasAdminHash;
if (hasAdminHash) {
  const answer = (await rl.question("SUPER_ADMIN_PASSWORD_HASH already set. Replace? (y/N) ")).trim().toLowerCase();
  setAdmin = answer === "y" || answer === "yes";
}

if (setAdmin) {
  rl.close();
  const pw1 = await hidden("Super-admin password: ");
  const pw2 = await hidden("Confirm password: ");
  if (pw1 !== pw2) {
    console.error("Passwords do not match.");
    process.exit(1);
  }
  if (pw1.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }
  const hash = await bcrypt.hash(pw1, 12);
  env = setKey(env, "SUPER_ADMIN_PASSWORD_HASH", hash);
  console.log("SUPER_ADMIN_PASSWORD_HASH set.");
} else {
  rl.close();
}

writeFileSync(envPath, env);
console.log(`Wrote ${envPath}`);

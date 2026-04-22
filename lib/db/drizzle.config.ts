import { defineConfig } from "drizzle-kit";
import path from "path";
import { config as loadEnv } from "dotenv";

// Load the workspace .env (two levels up from lib/db) so drizzle-kit works
// without having to export DATABASE_URL in the shell.
loadEnv({ path: path.resolve(__dirname, "..", "..", ".env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});

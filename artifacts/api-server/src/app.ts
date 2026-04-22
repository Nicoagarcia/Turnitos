import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "@workspace/db";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(helmet());

const isProd = process.env["NODE_ENV"] === "production";
const frontOrigin = process.env["FRONT_ORIGIN"];
if (!isProd) {
  // In development the frontend runs on a separate Vite port and proxies /api.
  // Still, leaving CORS open to the front origin covers the case where the
  // frontend is served from a different port without Vite's proxy.
  app.use(
    cors({
      origin: frontOrigin ?? true,
      credentials: true,
    }),
  );
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionSecret = process.env["SESSION_SECRET"];
if (!sessionSecret) {
  throw new Error("SESSION_SECRET environment variable is required");
}

if (!process.env["SUPER_ADMIN_USER"] || !process.env["SUPER_ADMIN_PASSWORD_HASH"]) {
  logger.warn("SUPER_ADMIN_USER / SUPER_ADMIN_PASSWORD_HASH not configured. The /admin panel will be unusable. Run `pnpm gen-secrets`.");
}

const PgSession = connectPgSimple(session);
app.use(
  session({
    store: new PgSession({
      pool,
      tableName: "user_sessions",
      createTableIfMissing: true,
    }),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: isProd ? "none" : "lax",
    },
  }),
);

app.use("/api", router);

export default app;

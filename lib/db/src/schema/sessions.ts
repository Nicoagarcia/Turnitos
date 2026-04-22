import { pgTable, varchar, json, timestamp, index } from "drizzle-orm/pg-core";

// Managed by connect-pg-simple. Kept in the schema so drizzle-kit doesn't
// treat it as drift.
export const userSessionsTable = pgTable(
  "user_sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: json("sess").notNull(),
    expire: timestamp("expire", { precision: 6, withTimezone: false }).notNull(),
  },
  (table) => [index("IDX_user_sessions_expire").on(table.expire)],
);

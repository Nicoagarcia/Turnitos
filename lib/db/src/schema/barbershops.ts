import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const barbershopsTable = pgTable("barbershops", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  logoUrl: text("logo_url"),
  phone: text("phone"),
  email: text("email"),
  paymentEnabled: boolean("payment_enabled").notNull().default(false),
  paymentProvider: text("payment_provider"),
  // Owner authentication
  ownerPin: text("owner_pin"),
  // Mercado Pago integration
  mpLink: text("mp_link"),
  // WhatsApp payment option
  whatsappAlias: text("whatsapp_alias"),
  whatsappPhone: text("whatsapp_phone"),
  // Require payment/WhatsApp proof before booking is stored
  requirePaymentToBook: boolean("require_payment_to_book").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBarbershopSchema = createInsertSchema(barbershopsTable).omit({ id: true, createdAt: true });
export type InsertBarbershop = z.infer<typeof insertBarbershopSchema>;
export type Barbershop = typeof barbershopsTable.$inferSelect;

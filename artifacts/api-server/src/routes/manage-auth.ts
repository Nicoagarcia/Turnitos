import { Router, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { barbershopsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { OwnerLoginBody } from "@workspace/api-zod";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "rate_limited", message: "Demasiados intentos. Probá de nuevo en unos minutos." },
});

router.post("/auth", loginLimiter, async (req: Request, res: Response) => {
  const parsed = OwnerLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "bad_request", message: "Slug y PIN requeridos" });
    return;
  }

  const { slug, pin } = parsed.data;

  const [shop] = await db
    .select()
    .from(barbershopsTable)
    .where(eq(barbershopsTable.slug, slug));

  if (!shop) {
    res.status(401).json({ error: "invalid_credentials", message: "Peluquería no encontrada" });
    return;
  }

  if (!shop.ownerPin) {
    res.status(401).json({ error: "no_pin_set", message: "Esta peluquería no tiene PIN configurado. Contactá al administrador." });
    return;
  }

  const ok = await bcrypt.compare(pin, shop.ownerPin);
  if (!ok) {
    res.status(401).json({ error: "invalid_credentials", message: "PIN incorrecto" });
    return;
  }

  req.session.owners = { ...(req.session.owners ?? {}), [slug]: true };
  res.json({ ok: true, barbershopName: shop.name });
});

router.get("/auth/check", async (req: Request, res: Response) => {
  const slug = req.query.slug as string;
  if (!slug) {
    res.status(400).json({ error: "bad_request", message: "slug requerido" });
    return;
  }

  const authenticated = !!req.session.owners?.[slug];

  if (!authenticated) {
    res.json({ authenticated: false, barbershopName: null });
    return;
  }

  const [shop] = await db
    .select({ name: barbershopsTable.name })
    .from(barbershopsTable)
    .where(eq(barbershopsTable.slug, slug));

  res.json({ authenticated: true, barbershopName: shop?.name ?? null });
});

router.post("/auth/logout", async (req: Request, res: Response) => {
  const slug = req.body?.slug as string | undefined;
  if (slug && req.session.owners) {
    delete req.session.owners[slug];
  }
  res.json({ ok: true });
});

export default router;

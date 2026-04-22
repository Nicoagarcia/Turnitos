import { Router, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "rate_limited", message: "Demasiados intentos. Probá de nuevo en unos minutos." },
});

router.post("/auth", loginLimiter, async (req: Request, res: Response) => {
  const { user, password } = req.body ?? {};
  if (typeof user !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "bad_request", message: "Usuario y contraseña requeridos" });
    return;
  }

  const expectedUser = process.env["SUPER_ADMIN_USER"];
  const expectedHash = process.env["SUPER_ADMIN_PASSWORD_HASH"];

  if (!expectedUser || !expectedHash) {
    res.status(500).json({ error: "not_configured", message: "Super-admin no configurado en el servidor." });
    return;
  }

  if (user !== expectedUser) {
    res.status(401).json({ error: "invalid_credentials", message: "Credenciales inválidas" });
    return;
  }

  const ok = await bcrypt.compare(password, expectedHash);
  if (!ok) {
    res.status(401).json({ error: "invalid_credentials", message: "Credenciales inválidas" });
    return;
  }

  req.session.superAdmin = true;
  res.json({ ok: true, user: expectedUser });
});

router.get("/auth/check", (req: Request, res: Response) => {
  res.json({ authenticated: !!req.session.superAdmin, user: req.session.superAdmin ? process.env["SUPER_ADMIN_USER"] ?? null : null });
});

router.post("/auth/logout", (req: Request, res: Response) => {
  delete req.session.superAdmin;
  res.json({ ok: true });
});

export default router;

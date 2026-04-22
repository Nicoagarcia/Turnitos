import type { Request, Response, NextFunction, RequestHandler } from "express";
import { db, barbershopsTable, branchesTable, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

declare module "express-session" {
  interface SessionData {
    owners?: Record<string, true>;
    superAdmin?: true;
  }
}

export const requireSuperAdmin: RequestHandler = (req, res, next) => {
  if (!req.session.superAdmin) {
    res.status(401).json({ error: "unauthorized", message: "Super-admin session required" });
    return;
  }
  next();
};

type SlugSource = (req: Request) => string | undefined;

export function requireOwner(getSlug: SlugSource): RequestHandler {
  return (req, res, next) => {
    const slug = getSlug(req);
    if (!slug) {
      res.status(400).json({ error: "bad_request", message: "slug required" });
      return;
    }
    if (!req.session.owners?.[slug]) {
      res.status(401).json({ error: "unauthorized", message: "Owner session required" });
      return;
    }
    next();
  };
}

export async function isOwnerOfBarbershop(req: Request, barbershopId: number): Promise<boolean> {
  if (req.session.superAdmin) return true;
  const owners = req.session.owners;
  if (!owners) return false;
  const [shop] = await db
    .select({ slug: barbershopsTable.slug })
    .from(barbershopsTable)
    .where(eq(barbershopsTable.id, barbershopId));
  if (!shop) return false;
  return !!owners[shop.slug];
}

export async function assertBarbershopAccess(
  req: Request,
  res: Response,
  barbershopId: number,
): Promise<boolean> {
  const ok = await isOwnerOfBarbershop(req, barbershopId);
  if (!ok) {
    res.status(403).json({ error: "forbidden", message: "Not allowed to access this barbershop" });
    return false;
  }
  return true;
}

export async function assertBranchAccess(
  req: Request,
  res: Response,
  branchId: number,
): Promise<boolean> {
  const [row] = await db
    .select({ barbershopId: branchesTable.barbershopId })
    .from(branchesTable)
    .where(eq(branchesTable.id, branchId));
  if (!row) {
    res.status(404).json({ error: "not_found", message: "Branch not found" });
    return false;
  }
  return assertBarbershopAccess(req, res, row.barbershopId);
}

export async function assertServiceAccess(
  req: Request,
  res: Response,
  serviceId: number,
): Promise<boolean> {
  const [row] = await db
    .select({ barbershopId: branchesTable.barbershopId })
    .from(servicesTable)
    .innerJoin(branchesTable, eq(branchesTable.id, servicesTable.branchId))
    .where(eq(servicesTable.id, serviceId));
  if (!row) {
    res.status(404).json({ error: "not_found", message: "Service not found" });
    return false;
  }
  return assertBarbershopAccess(req, res, row.barbershopId);
}

export function requireOwnerOrAdmin(getSlug: SlugSource): RequestHandler {
  return (req, res, next) => {
    if (req.session.superAdmin) {
      next();
      return;
    }
    const slug = getSlug(req);
    if (slug && req.session.owners?.[slug]) {
      next();
      return;
    }
    res.status(401).json({ error: "unauthorized", message: "Owner or super-admin session required" });
  };
}

// Bypass helper for mixed handlers where we want to call next() inline
export function ensureAuth(req: Request, res: Response): boolean {
  if (!req.session.superAdmin && !req.session.owners) {
    res.status(401).json({ error: "unauthorized", message: "Authentication required" });
    return false;
  }
  return true;
}

export type { Request, Response, NextFunction };

import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import {
  barbershopsTable,
  branchesTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateBarbershopBody, GetBarbershopParams, UpdateBarbershopBody } from "@workspace/api-zod";
import { requireSuperAdmin, assertBarbershopAccess } from "../middlewares/auth";

const router = Router();

// Never leak the ownerPin hash over the wire.
const PUBLIC_FIELDS = {
  id: barbershopsTable.id,
  name: barbershopsTable.name,
  slug: barbershopsTable.slug,
  description: barbershopsTable.description,
  logoUrl: barbershopsTable.logoUrl,
  phone: barbershopsTable.phone,
  email: barbershopsTable.email,
  paymentEnabled: barbershopsTable.paymentEnabled,
  paymentProvider: barbershopsTable.paymentProvider,
  mpLink: barbershopsTable.mpLink,
  whatsappAlias: barbershopsTable.whatsappAlias,
  whatsappPhone: barbershopsTable.whatsappPhone,
  requirePaymentToBook: barbershopsTable.requirePaymentToBook,
  createdAt: barbershopsTable.createdAt,
} as const;

// Public: list all barbershops (without ownerPin). Used by landing page.
router.get("/", async (_req: Request, res: Response) => {
  const shops = await db
    .select(PUBLIC_FIELDS)
    .from(barbershopsTable)
    .orderBy(barbershopsTable.createdAt);

  const shopsWithBranches = await Promise.all(
    shops.map(async (shop) => {
      const branches = await db
        .select()
        .from(branchesTable)
        .where(eq(branchesTable.barbershopId, shop.id));
      return { ...shop, branches };
    })
  );

  res.json(shopsWithBranches);
});

// Admin-only: create a new barbershop.
router.post("/", requireSuperAdmin, async (req: Request, res: Response) => {
  const body = CreateBarbershopBody.parse(req.body);
  const [shop] = await db.insert(barbershopsTable).values(body).returning(PUBLIC_FIELDS);
  res.status(201).json({ ...shop, branches: [] });
});

// Public: get a barbershop by id (without ownerPin).
router.get("/:id", async (req: Request, res: Response) => {
  const { id } = GetBarbershopParams.parse({ id: Number(req.params.id) });
  const [shop] = await db
    .select(PUBLIC_FIELDS)
    .from(barbershopsTable)
    .where(eq(barbershopsTable.id, id));

  if (!shop) {
    res.status(404).json({ error: "not_found", message: "Barbershop not found" });
    return;
  }

  const branches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.barbershopId, shop.id));

  res.json({ ...shop, branches });
});

// Owner or super-admin: update barbershop.
router.put("/:id", async (req: Request, res: Response) => {
  const { id } = GetBarbershopParams.parse({ id: Number(req.params.id) });
  if (!(await assertBarbershopAccess(req, res, id))) return;

  const body = UpdateBarbershopBody.parse(req.body);

  const [shop] = await db
    .update(barbershopsTable)
    .set(body)
    .where(eq(barbershopsTable.id, id))
    .returning(PUBLIC_FIELDS);

  if (!shop) {
    res.status(404).json({ error: "not_found", message: "Barbershop not found" });
    return;
  }

  const branches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.barbershopId, shop.id));

  res.json({ ...shop, branches });
});

// Public: list branches of a barbershop.
router.get("/:id/branches", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const branches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.barbershopId, id))
    .orderBy(branchesTable.createdAt);
  res.json(branches);
});

export default router;

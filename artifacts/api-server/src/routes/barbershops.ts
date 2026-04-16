import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import {
  barbershopsTable,
  branchesTable,
  insertBarbershopSchema,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateBarbershopBody, GetBarbershopParams, UpdateBarbershopBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  const shops = await db
    .select()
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

router.post("/", async (req: Request, res: Response) => {
  const body = CreateBarbershopBody.parse(req.body);
  const [shop] = await db.insert(barbershopsTable).values(body).returning();
  res.status(201).json({ ...shop, branches: [] });
});

router.get("/:id", async (req: Request, res: Response) => {
  const { id } = GetBarbershopParams.parse({ id: Number(req.params.id) });
  const [shop] = await db
    .select()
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

router.put("/:id", async (req: Request, res: Response) => {
  const { id } = GetBarbershopParams.parse({ id: Number(req.params.id) });
  const body = UpdateBarbershopBody.parse(req.body);

  const [shop] = await db
    .update(barbershopsTable)
    .set(body)
    .where(eq(barbershopsTable.id, id))
    .returning();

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

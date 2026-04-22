import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateServiceBody,
  UpdateServiceParams,
  UpdateServiceBody,
  DeleteServiceParams,
} from "@workspace/api-zod";
import { assertBranchAccess, assertServiceAccess } from "../middlewares/auth";

const router = Router();

// Owner or admin: create a service under a branch.
router.post("/", async (req: Request, res: Response) => {
  const body = CreateServiceBody.parse(req.body);
  if (!(await assertBranchAccess(req, res, body.branchId))) return;
  const [service] = await db.insert(servicesTable).values({
    ...body,
    price: String(body.price),
  }).returning();
  res.status(201).json({ ...service, price: Number(service!.price) });
});

// Owner or admin: update service.
router.put("/:id", async (req: Request, res: Response) => {
  const { id } = UpdateServiceParams.parse({ id: Number(req.params.id) });
  if (!(await assertServiceAccess(req, res, id))) return;

  const body = UpdateServiceBody.parse(req.body);

  const [service] = await db
    .update(servicesTable)
    .set({ ...body, price: body.price !== undefined ? String(body.price) : undefined })
    .where(eq(servicesTable.id, id))
    .returning();

  if (!service) {
    res.status(404).json({ error: "not_found", message: "Service not found" });
    return;
  }
  res.json({ ...service, price: Number(service.price) });
});

// Owner or admin: delete service.
router.delete("/:id", async (req: Request, res: Response) => {
  const { id } = DeleteServiceParams.parse({ id: Number(req.params.id) });
  if (!(await assertServiceAccess(req, res, id))) return;
  await db.delete(servicesTable).where(eq(servicesTable.id, id));
  res.status(204).send();
});

export default router;

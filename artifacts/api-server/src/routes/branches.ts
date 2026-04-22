import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { branchesTable, servicesTable, appointmentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateBranchBody,
  GetBranchParams,
  UpdateBranchBody,
  DeleteBranchParams,
  ListBranchServicesParams,
} from "@workspace/api-zod";
import { assertBarbershopAccess, assertBranchAccess } from "../middlewares/auth";

const router = Router();

// Owner or admin: create a branch under a barbershop.
router.post("/", async (req: Request, res: Response) => {
  const body = CreateBranchBody.parse(req.body);
  if (!(await assertBarbershopAccess(req, res, body.barbershopId))) return;
  const [branch] = await db.insert(branchesTable).values(body).returning();
  res.status(201).json(branch);
});

// Public: get branch details (used by booking flow).
router.get("/:id", async (req: Request, res: Response) => {
  const { id } = GetBranchParams.parse({ id: Number(req.params.id) });
  const [branch] = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.id, id));

  if (!branch) {
    res.status(404).json({ error: "not_found", message: "Branch not found" });
    return;
  }
  res.json(branch);
});

// Owner or admin: update branch.
router.put("/:id", async (req: Request, res: Response) => {
  const { id } = GetBranchParams.parse({ id: Number(req.params.id) });
  if (!(await assertBranchAccess(req, res, id))) return;

  const body = UpdateBranchBody.parse(req.body);

  const [branch] = await db
    .update(branchesTable)
    .set(body)
    .where(eq(branchesTable.id, id))
    .returning();

  if (!branch) {
    res.status(404).json({ error: "not_found", message: "Branch not found" });
    return;
  }
  res.json(branch);
});

// Owner or admin: delete branch.
router.delete("/:id", async (req: Request, res: Response) => {
  const { id } = DeleteBranchParams.parse({ id: Number(req.params.id) });
  if (!(await assertBranchAccess(req, res, id))) return;
  await db.delete(branchesTable).where(eq(branchesTable.id, id));
  res.status(204).send();
});

// Public: list services of a branch (booking flow).
router.get("/:id/services", async (req: Request, res: Response) => {
  const { id } = ListBranchServicesParams.parse({ id: Number(req.params.id) });
  const services = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.branchId, id));

  const mapped = services.map((s) => ({ ...s, price: Number(s.price) }));
  res.json(mapped);
});

// Public: get availability for a branch on a given date.
router.get("/:id/availability", async (req: Request, res: Response) => {
  const branchId = Number(req.params.id);
  const date = req.query.date as string;
  const serviceIdRaw = req.query.serviceId;
  const serviceId = serviceIdRaw ? Number(serviceIdRaw) : undefined;

  if (!date) {
    res.status(400).json({ error: "bad_request", message: "date is required" });
    return;
  }

  const [branch] = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.id, branchId));

  if (!branch) {
    res.status(404).json({ error: "not_found", message: "Branch not found" });
    return;
  }

  let durationMinutes = branch.slotDurationMinutes;
  if (serviceId) {
    const [service] = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId));
    if (service) durationMinutes = service.durationMinutes;
  }

  const existingAppointments = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.branchId, branchId),
        eq(appointmentsTable.date, date),
      )
    );

  const bookedTimes = new Set(
    existingAppointments
      .filter((a) => a.status !== "cancelled")
      .map((a) => a.time)
  );

  const slots: { time: string; available: boolean }[] = [];
  const [openH, openM] = branch.openTime.split(":").map(Number);
  const [closeH, closeM] = branch.closeTime.split(":").map(Number);
  const openMinutes = openH! * 60 + openM!;
  const closeMinutes = closeH! * 60 + closeM!;

  for (let m = openMinutes; m + durationMinutes <= closeMinutes; m += branch.slotDurationMinutes) {
    const h = Math.floor(m / 60).toString().padStart(2, "0");
    const min = (m % 60).toString().padStart(2, "0");
    const time = `${h}:${min}`;
    slots.push({ time, available: !bookedTimes.has(time) });
  }

  res.json({ date, branchId, slots });
});

export default router;

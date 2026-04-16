import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { branchesTable, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateBranchBody,
  GetBranchParams,
  UpdateBranchBody,
  DeleteBranchParams,
  ListBranchServicesParams,
} from "@workspace/api-zod";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  const body = CreateBranchBody.parse(req.body);
  const [branch] = await db.insert(branchesTable).values(body).returning();
  res.status(201).json(branch);
});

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

router.put("/:id", async (req: Request, res: Response) => {
  const { id } = UpdateBranchParams.parse({ id: Number(req.params.id) });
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

router.delete("/:id", async (req: Request, res: Response) => {
  const { id } = DeleteBranchParams.parse({ id: Number(req.params.id) });
  await db.delete(branchesTable).where(eq(branchesTable.id, id));
  res.status(204).send();
});

router.get("/:id/services", async (req: Request, res: Response) => {
  const { id } = ListBranchServicesParams.parse({ id: Number(req.params.id) });
  const services = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.branchId, id));

  const mapped = services.map((s) => ({ ...s, price: Number(s.price) }));
  res.json(mapped);
});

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

  const { appointmentsTable } = await import("@workspace/db");
  const { and, eq: eqDrizzle } = await import("drizzle-orm");

  const existingAppointments = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eqDrizzle(appointmentsTable.branchId, branchId),
        eqDrizzle(appointmentsTable.date, date),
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
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  for (let m = openMinutes; m + durationMinutes <= closeMinutes; m += branch.slotDurationMinutes) {
    const h = Math.floor(m / 60).toString().padStart(2, "0");
    const min = (m % 60).toString().padStart(2, "0");
    const time = `${h}:${min}`;
    slots.push({ time, available: !bookedTimes.has(time) });
  }

  res.json({ date, branchId, slots });
});

export default router;

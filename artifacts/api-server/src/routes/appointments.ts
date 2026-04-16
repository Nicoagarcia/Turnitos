import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  branchesTable,
  servicesTable,
} from "@workspace/db";
import { and, eq, gte, lte, desc } from "drizzle-orm";
import {
  CreateAppointmentBody,
  GetAppointmentParams,
  UpdateAppointmentParams,
  UpdateAppointmentBody,
  CancelAppointmentParams,
  ListAppointmentsQueryParams,
} from "@workspace/api-zod";

const router = Router();

function formatAppointment(a: typeof appointmentsTable.$inferSelect, branch?: typeof branchesTable.$inferSelect | null, service?: typeof servicesTable.$inferSelect | null) {
  return {
    ...a,
    totalAmount: a.totalAmount ? Number(a.totalAmount) : null,
    branch: branch ? branch : null,
    service: service ? { ...service, price: Number(service.price) } : null,
  };
}

router.get("/", async (req: Request, res: Response) => {
  const params = ListAppointmentsQueryParams.parse({
    branchId: req.query.branchId ? Number(req.query.branchId) : undefined,
    date: req.query.date,
    status: req.query.status,
  });

  const conditions = [];
  if (params.branchId) conditions.push(eq(appointmentsTable.branchId, params.branchId));
  if (params.date) conditions.push(eq(appointmentsTable.date, params.date));
  if (params.status) conditions.push(eq(appointmentsTable.status, params.status as "pending" | "confirmed" | "cancelled" | "completed"));

  const appointments = await db
    .select()
    .from(appointmentsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(appointmentsTable.date), desc(appointmentsTable.time));

  const withRelations = await Promise.all(
    appointments.map(async (a) => {
      const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, a.branchId));
      const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, a.serviceId));
      return formatAppointment(a, branch, service);
    })
  );

  res.json(withRelations);
});

router.post("/", async (req: Request, res: Response) => {
  const body = CreateAppointmentBody.parse(req.body);

  const existing = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.branchId, body.branchId),
        eq(appointmentsTable.date, body.date),
        eq(appointmentsTable.time, body.time),
      )
    );

  const conflicting = existing.filter((a) => a.status !== "cancelled");
  if (conflicting.length > 0) {
    res.status(409).json({ error: "conflict", message: "This time slot is already booked" });
    return;
  }

  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, body.serviceId));

  const [appointment] = await db.insert(appointmentsTable).values({
    ...body,
    status: "pending",
    paymentStatus: "not_required",
    totalAmount: service ? String(service.price) : null,
  }).returning();

  const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, appointment.branchId));
  res.status(201).json(formatAppointment(appointment, branch, service));
});

router.get("/:id", async (req: Request, res: Response) => {
  const { id } = GetAppointmentParams.parse({ id: Number(req.params.id) });
  const [appointment] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, id));

  if (!appointment) {
    res.status(404).json({ error: "not_found", message: "Appointment not found" });
    return;
  }

  const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, appointment.branchId));
  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, appointment.serviceId));
  res.json(formatAppointment(appointment, branch, service));
});

router.put("/:id", async (req: Request, res: Response) => {
  const { id } = UpdateAppointmentParams.parse({ id: Number(req.params.id) });
  const body = UpdateAppointmentBody.parse(req.body);

  const [appointment] = await db
    .update(appointmentsTable)
    .set(body)
    .where(eq(appointmentsTable.id, id))
    .returning();

  if (!appointment) {
    res.status(404).json({ error: "not_found", message: "Appointment not found" });
    return;
  }

  const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, appointment.branchId));
  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, appointment.serviceId));
  res.json(formatAppointment(appointment, branch, service));
});

router.delete("/:id", async (req: Request, res: Response) => {
  const { id } = CancelAppointmentParams.parse({ id: Number(req.params.id) });
  const [appointment] = await db
    .update(appointmentsTable)
    .set({ status: "cancelled" })
    .where(eq(appointmentsTable.id, id))
    .returning();

  if (!appointment) {
    res.status(404).json({ error: "not_found", message: "Appointment not found" });
    return;
  }

  const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, appointment.branchId));
  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, appointment.serviceId));
  res.json(formatAppointment(appointment, branch, service));
});

export { router as appointmentsRouter };
export default router;

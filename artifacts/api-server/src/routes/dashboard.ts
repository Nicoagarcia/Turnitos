import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  branchesTable,
  servicesTable,
} from "@workspace/db";
import { and, eq, gte, inArray } from "drizzle-orm";
import { assertBarbershopAccess } from "../middlewares/auth";

const router = Router();

router.get("/stats", async (req: Request, res: Response) => {
  const barbershopId = Number(req.query.barbershopId);
  if (!barbershopId) {
    res.status(400).json({ error: "bad_request", message: "barbershopId is required" });
    return;
  }
  if (!(await assertBarbershopAccess(req, res, barbershopId))) return;

  const branches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.barbershopId, barbershopId));

  const branchIds = branches.map((b) => b.id);

  const today = new Date().toISOString().split("T")[0];
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekStartStr = weekStart.toISOString().split("T")[0];
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndStr = weekEnd.toISOString().split("T")[0];

  if (branchIds.length === 0) {
    res.json({
      totalAppointmentsToday: 0,
      totalAppointmentsThisWeek: 0,
      totalRevenue: 0,
      pendingAppointments: 0,
      confirmedAppointments: 0,
      cancelledAppointments: 0,
      totalBranches: 0,
      totalServices: 0,
    });
    return;
  }

  const allAppointments = await db
    .select()
    .from(appointmentsTable)
    .where(inArray(appointmentsTable.branchId, branchIds));

  const todayAppts = allAppointments.filter((a) => a.date === today && a.status !== "cancelled");
  const weekAppts = allAppointments.filter((a) => a.date >= weekStartStr && a.date <= weekEndStr && a.status !== "cancelled");
  const revenue = allAppointments
    .filter((a) => a.status === "completed")
    .reduce((sum, a) => sum + (a.totalAmount ? Number(a.totalAmount) : 0), 0);

  const pending = allAppointments.filter((a) => a.status === "pending").length;
  const confirmed = allAppointments.filter((a) => a.status === "confirmed").length;
  const cancelled = allAppointments.filter((a) => a.status === "cancelled").length;

  const allServices = await db
    .select()
    .from(servicesTable)
    .where(inArray(servicesTable.branchId, branchIds));

  res.json({
    totalAppointmentsToday: todayAppts.length,
    totalAppointmentsThisWeek: weekAppts.length,
    totalRevenue: revenue,
    pendingAppointments: pending,
    confirmedAppointments: confirmed,
    cancelledAppointments: cancelled,
    totalBranches: branches.length,
    totalServices: allServices.length,
  });
});

router.get("/upcoming", async (req: Request, res: Response) => {
  const barbershopId = Number(req.query.barbershopId);
  const limit = Number(req.query.limit) || 10;

  if (!barbershopId) {
    res.status(400).json({ error: "bad_request", message: "barbershopId is required" });
    return;
  }
  if (!(await assertBarbershopAccess(req, res, barbershopId))) return;

  const branches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.barbershopId, barbershopId));

  const branchIds = branches.map((b) => b.id);

  if (branchIds.length === 0) {
    res.json([]);
    return;
  }

  const today = new Date().toISOString().split("T")[0];

  const upcoming = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        inArray(appointmentsTable.branchId, branchIds),
        gte(appointmentsTable.date, today),
      )
    )
    .orderBy(appointmentsTable.date, appointmentsTable.time)
    .limit(limit);

  const withRelations = await Promise.all(
    upcoming.map(async (a) => {
      const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, a.branchId));
      const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, a.serviceId));
      return {
        ...a,
        totalAmount: a.totalAmount ? Number(a.totalAmount) : null,
        branch: branch || null,
        service: service ? { ...service, price: Number(service.price) } : null,
      };
    })
  );

  res.json(withRelations);
});

export default router;

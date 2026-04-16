import { Router, type IRouter } from "express";
import healthRouter from "./health";
import barbershopsRouter from "./barbershops";
import branchesRouter from "./branches";
import servicesRouter from "./services";
import appointmentsRouter from "./appointments";
import dashboardRouter from "./dashboard";
import manageAuthRouter from "./manage-auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/barbershops", barbershopsRouter);
router.use("/branches", branchesRouter);
router.use("/services", servicesRouter);
router.use("/appointments", appointmentsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/manage", manageAuthRouter);

export default router;

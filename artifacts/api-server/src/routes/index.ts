import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import transactionsRouter from "./transactions";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(transactionsRouter);
router.use(dashboardRouter);

export default router;

import { Router } from "express";
import { ReportController } from "../controllers/report.controller";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);

router.get("/gross-profit", asyncHandler(ReportController.grossProfit));
router.get("/gross-profit-margin", asyncHandler(ReportController.grossProfitMargin));
router.get("/break-even", asyncHandler(ReportController.breakEven));

export default router;

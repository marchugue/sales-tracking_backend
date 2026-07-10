import { Router } from "express";
import { RevenueController } from "../controllers/revenue.controller";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);

// /report must come before /:id, or "report" would be matched as an id.
router.get("/report", asyncHandler(RevenueController.report));
router.post("/", asyncHandler(RevenueController.create));
router.get("/", asyncHandler(RevenueController.list));
router.get("/:id", asyncHandler(RevenueController.getById));
router.patch("/:id", asyncHandler(RevenueController.update));
router.delete("/:id", asyncHandler(RevenueController.remove));

export default router;

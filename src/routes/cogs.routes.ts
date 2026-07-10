import { Router } from "express";
import { CogsController } from "../controllers/cogs.controller";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);

// /report must come before /:id, or "report" would be matched as an id.
router.get("/report", asyncHandler(CogsController.report));
router.post("/", asyncHandler(CogsController.create));
router.get("/", asyncHandler(CogsController.list));
router.get("/:id", asyncHandler(CogsController.getById));
router.patch("/:id", asyncHandler(CogsController.update));
router.delete("/:id", asyncHandler(CogsController.remove));

export default router;

import { Router } from "express";
import { UtilityController } from "../controllers/utility.controller";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);

router.post("/", asyncHandler(UtilityController.create));
router.get("/", asyncHandler(UtilityController.list));
router.get("/:id", asyncHandler(UtilityController.getById));
router.patch("/:id", asyncHandler(UtilityController.update));
router.delete("/:id", asyncHandler(UtilityController.remove));

export default router;

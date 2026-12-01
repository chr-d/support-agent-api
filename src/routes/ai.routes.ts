import { Router } from "express";
import { supportController } from "../controllers/support.controller.ts";
import { approvalController } from "../controllers/approval.controller.ts";
import { requireReviewer } from "../middleware/auth.middleware.ts";

const router = Router();

router.post("/customer-support", supportController);

router.post("/approvals/:id", requireReviewer, approvalController);

export default router;

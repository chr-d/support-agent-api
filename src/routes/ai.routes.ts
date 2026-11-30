import { Router } from "express";

import { supportController } from "../controllers/support.controller.ts";
import { approvalController } from "../controllers/approval.controller.ts";

const router = Router();

router.post("/customer-support", supportController);

router.post("/approvals/:id", approvalController);

export default router;

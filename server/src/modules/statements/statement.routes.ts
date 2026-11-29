import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";

import {
  requestStatementController,
  getStatementsController,
  getStatementController,
  downloadStatementController,
} from "./statement.controller.js";

const router = Router();

router.use(authenticate);

router.post("/", requestStatementController);

router.get("/", getStatementsController);

router.get("/:statementId", getStatementController);

router.get(
  "/:statementId/download",
  downloadStatementController
);

export default router;
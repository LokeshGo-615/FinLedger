import { z } from "zod";

import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

import {
  requestStatement,
  getStatements,
  getStatementById,
  downloadStatement,
} from "./statement.service.js";

const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/);

const statementSchema = z.object({
  accountId: idSchema,
  fromDate: z.iso.datetime(),
  toDate: z.iso.datetime(),
}).strict();

export const requestStatementController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = statementSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(400, "Invalid statement request");
    }

    const result = await requestStatement(
      req.user.id,
      parsed.data
    );

    res.status(202).json(
      new ApiResponse(
        202,
        result,
        "Statement generation requested"
      )
    );
  }
);

export const getStatementsController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const statements = await getStatements(req.user.id);

    res.status(200).json(
      new ApiResponse(200, statements, "Statements fetched")
    );
  }
);

export const getStatementController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = idSchema.safeParse(req.params.statementId);

    if (!parsed.success) {
      throw new ApiError(400, "Invalid statement ID");
    }

    const statement = await getStatementById(
      req.user.id,
      parsed.data
    );

    res.status(200).json(
      new ApiResponse(200, statement, "Statement fetched")
    );
  }
);

export const downloadStatementController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = idSchema.safeParse(req.params.statementId);

    if (!parsed.success) {
      throw new ApiError(400, "Invalid statement ID");
    }

    const pdf = await downloadStatement(
      req.user.id,
      parsed.data
    );

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="FinLedger-${parsed.data}.pdf"`
    );

    res.setHeader("Cache-Control", "private, no-store");

    res.status(200).send(pdf);
  }
);
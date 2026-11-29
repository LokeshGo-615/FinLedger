import { randomUUID } from "node:crypto";

import { Statement } from "./statement.model.js";

const LEASE_DURATION = 120_000;

export async function claimStatement(
  statementId: string
) {
  const now = new Date();
  const lockToken = randomUUID();

  const statement = await Statement.findOneAndUpdate(
    {
      _id: statementId,

      $or: [
        {
          status: "PENDING",
        },
        {
          status: "PROCESSING",

          $or: [
            { lockedUntil: null },
            { lockedUntil: { $lte: now } },
          ],
        },
      ],
    },
    {
      $set: {
        status: "PROCESSING",
        lockToken,
        lockedUntil: new Date(
          Date.now() + LEASE_DURATION
        ),
        error: null,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!statement) return null;

  return {
    statement,
    lockToken,
  };
}

export async function releaseStatement(
  statementId: string,
  lockToken: string,
  finalAttempt: boolean
) {
  await Statement.updateOne(
    {
      _id: statementId,
      status: "PROCESSING",
      lockToken,
    },
    {
      $set: {
        status: finalAttempt ? "FAILED" : "PENDING",

        error: finalAttempt
          ? "Statement generation failed"
          : null,

        lockToken: null,
        lockedUntil: null,
      },
    }
  );
}
import { Types } from "mongoose";
import PDFDocument from "pdfkit";

import { Statement } from "./statement.model.js";
import { Account } from "../account/account.model.js";
import { LedgerEntry } from "../ledger/ledger.model.js";

import { ApiError } from "../../utils/ApiError.js";
import { env } from "../../config/env.js";

const MAX_TRANSACTIONS = 2000;
const MAX_PDF_SIZE = 5 * 1024 * 1024;
const MAX_DATE_RANGE = 90 * 24 * 60 * 60 * 1000;

interface StatementInput {
  accountId: string;
  fromDate: string;
  toDate: string;
}

function formatMoney(amount: number): string {
  return `INR ${(amount / 100).toFixed(2)}`;
}

export async function requestStatement(
  userId: string,
  input: StatementInput
) {
  if (!env.QUEUE_ENABLED) {
    throw new ApiError(503, "Statement generation unavailable");
  }

  const fromDate = new Date(input.fromDate);
  const toDate = new Date(input.toDate);

  if (
    !Number.isFinite(fromDate.getTime()) ||
    !Number.isFinite(toDate.getTime()) ||
    fromDate >= toDate ||
    toDate.getTime() > Date.now() ||
    toDate.getTime() - fromDate.getTime() > MAX_DATE_RANGE
  ) {
    throw new ApiError(400, "Invalid statement date range");
  }

  const account = await Account.findOne({
    _id: input.accountId,
    userId: new Types.ObjectId(userId),
  });

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  const statement = await Statement.create({
    userId: new Types.ObjectId(userId),
    accountId: account._id,
    fromDate,
    toDate,
    status: "PENDING",
  });

  return {
    id: statement._id,
    status: statement.status,
    fromDate,
    toDate,
  };
}

export async function getStatements(userId: string) {
  return Statement.find({
    userId: new Types.ObjectId(userId),
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .select("-pdfData -userId")
    .lean();
}

export async function getStatementById(
  userId: string,
  statementId: string
) {
  const statement = await Statement.findOne({
    _id: statementId,
    userId: new Types.ObjectId(userId),
  }).select("-pdfData -userId");

  if (!statement) {
    throw new ApiError(404, "Statement not found");
  }

  return statement;
}

export async function downloadStatement(
  userId: string,
  statementId: string
) {
  const statement = await Statement.findOne({
    _id: statementId,
    userId: new Types.ObjectId(userId),
  }).select("+pdfData");

  if (!statement) {
    throw new ApiError(404, "Statement not found");
  }

  if (
    statement.status !== "COMPLETED" ||
    !statement.pdfData
  ) {
    throw new ApiError(409, "Statement is not ready");
  }

  return statement.pdfData;
}

export async function generateStatement(
  statementId: string
) {
  const statement = await Statement.findOneAndUpdate(
    {
      _id: statementId,
      status: { $in: ["PENDING", "PROCESSING"] },
    },
    {
      $set: {
        status: "PROCESSING",
        error: null,
      },
    },
    { returnDocument: "after" }
  );

  if (!statement) return;

  const account = await Account.findOne({
    _id: statement.accountId,
    userId: statement.userId,
  });

  if (!account) {
    throw new Error("Account not found");
  }

  // Calculate opening balance from historical ledger.
  const openingResult = await LedgerEntry.aggregate([
    {
      $match: {
        accountId: account._id,
        accountKind: "CUSTOMER",
        createdAt: { $lt: statement.fromDate },
      },
    },
    {
      $group: {
        _id: null,
        balance: {
          $sum: {
            $cond: [
              { $eq: ["$direction", "CREDIT"] },
              "$amount",
              { $multiply: ["$amount", -1] },
            ],
          },
        },
      },
    },
  ]);

  const openingBalance: number =
    openingResult[0]?.balance ?? 0;

  const entries = await LedgerEntry.find({
    accountId: account._id,
    accountKind: "CUSTOMER",
    createdAt: {
      $gte: statement.fromDate,
      $lte: statement.toDate,
    },
  })
    .sort({ createdAt: 1, _id: 1 })
    .limit(MAX_TRANSACTIONS + 1)
    .lean();

  if (entries.length > MAX_TRANSACTIONS) {
    await Statement.updateOne(
      { _id: statementId, status: "PROCESSING" },
      {
        $set: {
          status: "FAILED",
          error: "Too many transactions. Select a shorter date range.",
        },
      }
    );

    return;
  }

  let totalCredit = 0;
  let totalDebit = 0;

  for (const entry of entries) {
    if (entry.direction === "CREDIT") {
      totalCredit += entry.amount;
    } else {
      totalDebit += entry.amount;
    }
  }

  const closingBalance =
    openingBalance + totalCredit - totalDebit;

  const pdf = await new Promise<Buffer>(
    (resolve, reject) => {
      const doc = new PDFDocument({
        size: "A4",
        margin: 45,
        bufferPages: true,
      });

      const chunks: Buffer[] = [];
      let size = 0;

      doc.on("data", (chunk: Buffer) => {
        size += chunk.length;

        if (size > MAX_PDF_SIZE) {
          doc.destroy(new Error("PDF size limit exceeded"));
          return;
        }

        chunks.push(chunk);
      });

      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.on("error", reject);

      doc
        .fontSize(28)
        .fillColor("#2563eb")
        .text("FinLedger");

      doc
        .fontSize(10)
        .fillColor("#64748b")
        .text("SIMULATED BANKING - DEMO STATEMENT");

      doc.moveDown();

      doc
        .fontSize(18)
        .fillColor("#111827")
        .text("Account Statement");

      doc.moveDown();

      doc.fontSize(11);

      doc.text(`Account: XXXX${account.accountNumber.slice(-4)}`);
      doc.text(`Account type: ${account.accountType}`);
      doc.text(`From: ${statement.fromDate.toISOString()}`);
      doc.text(`To: ${statement.toDate.toISOString()}`);

      doc.moveDown();

      doc.text(`Opening balance: ${formatMoney(openingBalance)}`);
      doc.text(`Total credits: ${formatMoney(totalCredit)}`);
      doc.text(`Total debits: ${formatMoney(totalDebit)}`);
      doc.text(`Closing balance: ${formatMoney(closingBalance)}`);

      doc.moveDown();

      function drawHeader() {
        const y = doc.y;

        doc
          .rect(45, y, 505, 25)
          .fill("#1e293b");

        doc.fillColor("#ffffff").fontSize(9);

        doc.text("Date (UTC)", 50, y + 8);
        doc.text("Type", 150, y + 8);
        doc.text("Amount", 250, y + 8);
        doc.text("Balance", 390, y + 8);

        doc.y = y + 30;
      }

      drawHeader();

      let runningBalance = openingBalance;

      for (const entry of entries) {
        if (doc.y > 740) {
          doc.addPage();
          drawHeader();
        }

        runningBalance +=
          entry.direction === "CREDIT"
            ? entry.amount
            : -entry.amount;

        const y = doc.y;

        doc.fillColor("#111827").fontSize(9);

        doc.text(
          entry.createdAt.toISOString().slice(0, 10),
          50,
          y
        );

        doc.text(entry.direction, 150, y);
        doc.text(formatMoney(entry.amount), 250, y);
        doc.text(formatMoney(runningBalance), 390, y);

        doc.y = y + 23;
      }

      doc.moveDown();

      doc
        .fontSize(9)
        .fillColor("#64748b")
        .text(
          "This statement contains simulated transactions only.",
          45,
          doc.y
        );

      doc.end();
    }
  );

  await Statement.updateOne(
    {
      _id: statementId,
      status: "PROCESSING",
    },
    {
      $set: {
        pdfData: pdf,
        status: "COMPLETED",
        completedAt: new Date(),
        error: null,
      },
    }
  );
}
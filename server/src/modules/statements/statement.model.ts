import { Schema, model, Types } from "mongoose";

export type StatementStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface IStatement {
  userId: Types.ObjectId;
  accountId: Types.ObjectId;
  fromDate: Date;
  toDate: Date;
  status: StatementStatus;
  pdfData: Buffer | null;
  error: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const statementSchema = new Schema<IStatement>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    accountId: {
      type: Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      immutable: true,
    },

    fromDate: {
      type: Date,
      required: true,
    },

    toDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "PENDING",
        "PROCESSING",
        "COMPLETED",
        "FAILED",
      ],
      default: "PENDING",
    },

    pdfData: {
      type: Buffer,
      default: null,
      select: false,
    },

    error: {
      type: String,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

statementSchema.index({
  userId: 1,
  createdAt: -1,
});

statementSchema.index({
  status: 1,
  updatedAt: 1,
});

export const Statement = model<IStatement>(
  "Statement",
  statementSchema
);
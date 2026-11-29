import { api } from "./axios";

import type { ApiResponse } from "../types/api.types";

import type {
  Statement,
  StatementPayload,
} from "../types/statement.types";

export const statementApi = {
  async createStatement(payload: StatementPayload) {
    const response = await api.post<
      ApiResponse<Statement>
    >("/statements", payload);

    return response.data.data;
  },

  async getStatements() {
    const response = await api.get<
      ApiResponse<Statement[]>
    >("/statements");

    return response.data.data;
  },

  async getStatement(statementId: string) {
    const response = await api.get<
      ApiResponse<Statement>
    >(`/statements/${statementId}`);

    return response.data.data;
  },

  async downloadStatement(statementId: string) {
    const response = await api.get<Blob>(
      `/statements/${statementId}/download`,
      {
        responseType: "blob",
      }
    );

    const url = URL.createObjectURL(response.data);

    const link = document.createElement("a");

    link.href = url;
    link.download = `FinLedger-${statementId}.pdf`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
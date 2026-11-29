
import request from "supertest";
import { randomUUID } from "node:crypto";

import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "@jest/globals";

import app from "../src/app.js";

import { User } from "../src/modules/users/user.model.js";
import { Account } from "../src/modules/account/account.model.js";
import { Session } from "../src/modules/auth/session.model.js";

import { Transaction } from "../src/modules/transactions/transaction.model.js";
import { LedgerEntry } from "../src/modules/ledger/ledger.model.js";
import { OutboxEvent } from "../src/modules/outbox/outbox.model.js";
import { Notification } from "../src/modules/notifications/notification.model.js";

describe("FinLedger Analytics Integration Tests", () => {
  const password = "TestPassword@12345";

  const BASE_URL = "/api/v1/analytics";
  const TRANSACTION_URL = "/api/v1/transactions";

  const testUserIds: string[] = [];

  let senderToken = "";
  let receiverToken = "";
  let outsiderToken = "";
  let emptyUserToken = "";

  let savingsAccountId = "";
  let currentAccountId = "";
  let receiverAccountId = "";
  let outsiderAccountId = "";

  // ==========================================
  // HELPER FUNCTIONS
  // ==========================================

  async function createTestUser() {
    const email = `analytics-${randomUUID()}@example.com`;

    const registration = await request(app)
      .post("/api/v1/auth/register")
      .send({
        fullName: "Analytics Test User",
        email,
        password,
      });

    expect(registration.status).toBe(201);

    const user = await User.findOne({ email });

    if (!user) {
      throw new Error("Test user creation failed");
    }

    testUserIds.push(user._id.toString());

    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email,
        password,
      });

    expect(login.status).toBe(200);

    const token = login.body.data.accessToken;

    if (!token) {
      throw new Error("Access token not returned");
    }

    return token as string;
  }

  async function createTestAccount(
    token: string,
    accountType: "SAVINGS" | "CURRENT" = "SAVINGS"
  ) {
    const response = await request(app)
      .post("/api/v1/accounts")
      .set("Authorization", `Bearer ${token}`)
      .send({ accountType });

    expect(response.status).toBe(201);

    const accountId =
      response.body.data.id ??
      response.body.data._id;

    if (!accountId) {
      throw new Error("Account ID not returned");
    }

    return accountId as string;
  }

  function deposit(
    accountId: string,
    amount: string,
    token: string
  ) {
    return request(app)
      .post(`${TRANSACTION_URL}/deposit`)
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", randomUUID())
      .send({
        accountId,
        amount,
      });
  }

  function withdraw(
    accountId: string,
    amount: string,
    token: string
  ) {
    return request(app)
      .post(`${TRANSACTION_URL}/withdraw`)
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", randomUUID())
      .send({
        accountId,
        amount,
      });
  }

  function transfer(
    sourceAccountId: string,
    destinationAccountId: string,
    amount: string,
    token: string
  ) {
    return request(app)
      .post(`${TRANSACTION_URL}/transfer`)
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", randomUUID())
      .send({
        sourceAccountId,
        destinationAccountId,
        amount,
      });
  }

  function dashboard(token = senderToken) {
    return request(app)
      .get(`${BASE_URL}/dashboard`)
      .set("Authorization", `Bearer ${token}`);
  }

  function cashFlow(
    token = senderToken,
    months?: number | string
  ) {
    const req = request(app)
      .get(`${BASE_URL}/cash-flow`)
      .set("Authorization", `Bearer ${token}`);

    if (months !== undefined) {
      req.query({ months });
    }

    return req;
  }

  function breakdown(
    token = senderToken,
    months = 6
  ) {
    return request(app)
      .get(`${BASE_URL}/breakdown`)
      .set("Authorization", `Bearer ${token}`)
      .query({ months });
  }

  function distribution(token = senderToken) {
    return request(app)
      .get(`${BASE_URL}/account-distribution`)
      .set("Authorization", `Bearer ${token}`);
  }

  // ==========================================
  // TEST SETUP
  // ==========================================

  beforeAll(async () => {
    await Transaction.init();
    await LedgerEntry.init();
    await OutboxEvent.init();

    senderToken = await createTestUser();
    receiverToken = await createTestUser();
    outsiderToken = await createTestUser();
    emptyUserToken = await createTestUser();

    savingsAccountId = await createTestAccount(
      senderToken,
      "SAVINGS"
    );

    currentAccountId = await createTestAccount(
      senderToken,
      "CURRENT"
    );

    receiverAccountId = await createTestAccount(
      receiverToken
    );

    outsiderAccountId = await createTestAccount(
      outsiderToken
    );

    // 1. Sender deposits Rs. 5000

    const depositResponse = await deposit(
      savingsAccountId,
      "5000.00",
      senderToken
    );

    expect(depositResponse.status).toBe(200);

    // 2. Sender withdraws Rs. 500

    const withdrawalResponse = await withdraw(
      savingsAccountId,
      "500.00",
      senderToken
    );

    expect(withdrawalResponse.status).toBe(200);

    // 3. External outgoing transfer: Rs. 1000

    const externalTransfer = await transfer(
      savingsAccountId,
      receiverAccountId,
      "1000.00",
      senderToken
    );

    expect(externalTransfer.status).toBe(200);

    // 4. Internal transfer: Rs. 700

    const internalTransfer = await transfer(
      savingsAccountId,
      currentAccountId,
      "700.00",
      senderToken
    );

    expect(internalTransfer.status).toBe(200);

    // 5. External incoming transfer: Rs. 200

    const incomingTransfer = await transfer(
      receiverAccountId,
      savingsAccountId,
      "200.00",
      receiverToken
    );

    expect(incomingTransfer.status).toBe(200);

    // 6. Unrelated user's deposit: Rs. 2000

    const outsiderDeposit = await deposit(
      outsiderAccountId,
      "2000.00",
      outsiderToken
    );

    expect(outsiderDeposit.status).toBe(200);
  }, 120000);

  // ==========================================
  // TEST CLEANUP
  // ==========================================

  afterAll(async () => {
    if (testUserIds.length === 0) return;

    const transactions = await Transaction.find({
      userId: { $in: testUserIds },
    }).select("_id");

    const transactionIds = transactions.map(
      transaction => transaction._id
    );

    await Notification.deleteMany({
      userId: { $in: testUserIds },
    });

    await OutboxEvent.deleteMany({
      transactionId: { $in: transactionIds },
    });

    await LedgerEntry.deleteMany({
      transactionId: { $in: transactionIds },
    });

    await Transaction.deleteMany({
      userId: { $in: testUserIds },
    });

    await Account.deleteMany({
      userId: { $in: testUserIds },
    });

    await Session.deleteMany({
      userId: { $in: testUserIds },
    });

    await User.deleteMany({
      _id: { $in: testUserIds },
    });
  }, 60000);

  // ==========================================
  // DASHBOARD TESTS
  // ==========================================

  // TEST 1

  it("rejects unauthenticated analytics requests", async () => {
    const endpoints = [
      "/dashboard",
      "/cash-flow",
      "/breakdown",
      "/account-distribution",
    ];

    for (const endpoint of endpoints) {
      const response = await request(app)
        .get(`${BASE_URL}${endpoint}`);

      expect(response.status).toBe(401);
    }
  });

  // TEST 2

  it("returns zero summary for a new user", async () => {
    const response = await dashboard(emptyUserToken);

    expect(response.status).toBe(200);

    expect(response.body.data).toMatchObject({
      totalBalance: 0,
      totalAccounts: 0,
      activeAccounts: 0,
      frozenAccounts: 0,
      closedAccounts: 0,
      totalTransactions: 0,
      inflow: 0,
      outflow: 0,
      netCashFlow: 0,
      currency: "INR",
    });
  });

  // TEST 3

  it("calculates total account balance correctly", async () => {
    const response = await dashboard();

    expect(response.status).toBe(200);

    expect(response.body.data.totalBalance)
      .toBe(370000);
  });

  // TEST 4

  it("counts accounts and their statuses correctly", async () => {
    const response = await dashboard();

    expect(response.status).toBe(200);

    expect(response.body.data).toMatchObject({
      totalAccounts: 2,
      activeAccounts: 2,
      frozenAccounts: 0,
      closedAccounts: 0,
    });
  });

  // TEST 5

  it("calculates monthly inflow correctly", async () => {
    const response = await dashboard();

    expect(response.status).toBe(200);

    expect(response.body.data.inflow)
      .toBe(520000);
  });

  // TEST 6

  it("calculates monthly outflow correctly", async () => {
    const response = await dashboard();

    expect(response.status).toBe(200);

    expect(response.body.data.outflow)
      .toBe(150000);
  });

  // TEST 7

  it("calculates net cash flow and transaction count", async () => {
    const response = await dashboard();

    expect(response.status).toBe(200);

    expect(response.body.data.netCashFlow)
      .toBe(370000);

    expect(response.body.data.totalTransactions)
      .toBe(5);
  });

  // ==========================================
  // CASH FLOW TESTS
  // ==========================================

  // TEST 8

  it("returns six months by default", async () => {
    const response = await cashFlow();

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(6);
  });

  // TEST 9

  it("supports custom month ranges", async () => {
    const response = await cashFlow(
      senderToken,
      3
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(3);

    const months = response.body.data.map(
      (item: { month: string }) => item.month
    );

    expect(months).toEqual([...months].sort());

    expect(new Set(months).size).toBe(3);

    const maximum = await cashFlow(
      senderToken,
      12
    );

    expect(maximum.status).toBe(200);
    expect(maximum.body.data).toHaveLength(12);
  });

  // TEST 10

  it("rejects invalid month ranges", async () => {
    const invalidValues = [
      0,
      -1,
      13,
      1.5,
      "abc",
    ];

    for (const value of invalidValues) {
      const response = await cashFlow(
        senderToken,
        value
      );

      expect(response.status).toBe(400);
    }

    const invalidBreakdown = await breakdown(
      senderToken,
      13
    );

    expect(invalidBreakdown.status).toBe(400);
  });

  // TEST 11

  it("returns zero values for months without transactions", async () => {
    const response = await cashFlow(
      emptyUserToken,
      6
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(6);

    for (const month of response.body.data) {
      expect(month.inflow).toBe(0);
      expect(month.outflow).toBe(0);
      expect(month.netCashFlow).toBe(0);
    }
  });

  // TEST 12

  it("includes incoming external transfers", async () => {
    const response = await cashFlow(
      receiverToken,
      1
    );

    expect(response.status).toBe(200);

    expect(response.body.data[0].inflow)
      .toBe(100000);
  });

  // TEST 13

  it("includes outgoing external transfers", async () => {
    const response = await cashFlow(
      receiverToken,
      1
    );

    expect(response.status).toBe(200);

    expect(response.body.data[0].outflow)
      .toBe(20000);

    expect(response.body.data[0].netCashFlow)
      .toBe(80000);
  });

  // TEST 14

  it("excludes internal transfers from overall cash flow", async () => {
    const response = await cashFlow(
      senderToken,
      1
    );

    expect(response.status).toBe(200);

    const currentMonth = response.body.data[0];

    expect(currentMonth).toMatchObject({
      inflow: 520000,
      outflow: 150000,
      netCashFlow: 370000,
    });
  });

  // ==========================================
  // TRANSACTION BREAKDOWN TESTS
  // ==========================================

  // TEST 15

  it("calculates deposit count and amount", async () => {
    const response = await breakdown();

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        {
          type: "DEPOSIT",
          count: 1,
          totalAmount: 500000,
        },
      ])
    );
  });

  // TEST 16

  it("calculates withdrawal count and amount", async () => {
    const response = await breakdown();

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        {
          type: "WITHDRAWAL",
          count: 1,
          totalAmount: 50000,
        },
      ])
    );
  });

  // TEST 17

  it("counts internal transfers only once", async () => {
    const response = await breakdown();

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        {
          type: "TRANSFER",
          count: 3,
          totalAmount: 190000,
        },
      ])
    );
  });

  // ==========================================
  // ACCOUNT DISTRIBUTION TESTS
  // ==========================================

  // TEST 18

  it("calculates account balance distribution correctly", async () => {
    const response = await distribution();

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(2);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        {
          accountType: "SAVINGS",
          count: 1,
          totalBalance: 300000,
        },
        {
          accountType: "CURRENT",
          count: 1,
          totalBalance: 70000,
        },
      ])
    );
  });

  // ==========================================
  // SECURITY TESTS
  // ==========================================

  // TEST 19

  it("isolates financial data between users", async () => {
    const senderResponse = await dashboard(
      senderToken
    );

    const outsiderResponse = await dashboard(
      outsiderToken
    );

    expect(senderResponse.status).toBe(200);
    expect(outsiderResponse.status).toBe(200);

    expect(senderResponse.body.data).toMatchObject({
      totalBalance: 370000,
      totalTransactions: 5,
      inflow: 520000,
      outflow: 150000,
    });

    expect(outsiderResponse.body.data).toMatchObject({
      totalBalance: 200000,
      totalTransactions: 1,
      inflow: 200000,
      outflow: 0,
    });
  });

  // TEST 20

  it("keeps repeated analytics requests isolated by user", async () => {
    const senderFirst = await cashFlow(
      senderToken,
      1
    );

    const outsider = await cashFlow(
      outsiderToken,
      1
    );

    const senderAgain = await cashFlow(
      senderToken,
      1
    );

    expect(senderFirst.status).toBe(200);
    expect(outsider.status).toBe(200);
    expect(senderAgain.status).toBe(200);

    expect(senderFirst.body.data)
      .toEqual(senderAgain.body.data);

    expect(senderFirst.body.data[0].inflow)
      .toBe(520000);

    expect(outsider.body.data[0].inflow)
      .toBe(200000);

    expect(senderFirst.body.data)
      .not.toEqual(outsider.body.data);
  });
});

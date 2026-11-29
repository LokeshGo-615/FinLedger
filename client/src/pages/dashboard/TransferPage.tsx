import { useRef, useState } from "react";
import type { FormEvent } from "react";

import axios from "axios";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccounts } from "../../hooks/useAccounts";
import { useTransactionMutation } from "../../hooks/useTransactions";
import { useAuthStore } from "../../store/auth.store";

import { transactionApi } from "../../api/transaction.api";

import {
    amountSchema,
    accountIdSchema,
} from "../../schemas/transaction.schema";

import { formatCurrency } from "../../utils/currency";
import { getApiErrorMessage } from "../../utils/apiError";

import {
    getPendingAttempt,
    savePendingAttempt,
    clearPendingAttempt} from "../../utils/transactionAttempt"

import type {
    TransactionAttempt,
    TransactionMode,
} from "../../utils/transactionAttempt";

import {
    Panel,
    PageHeading,
    LoadingState,
    ErrorState,
    inputClass,
    buttonClass,
} from "../../components/dashboard/DashboardUI";

type Mode = TransactionMode;

// Determine whether a new request was definitely rejected.

function isDefiniteRejection(error: unknown): boolean {
    if (!axios.isAxiosError(error)) return false;

    const status = error.response?.status;

    const message = String(
        error.response?.data?.message ?? ""
    ).toLowerCase();

    if (status === 409) {
        if (message.includes("idempotency")) {
            return false;
        }

        return message.includes("insufficient");
    }

    return (
        status !== undefined &&
        [400, 401, 403, 404, 422, 429].includes(status)
    );
}

// Isolate transaction state for each authenticated user.

export function TransferPage() {
    const userId = useAuthStore(state => state.user?.id);

    if (!userId) return <LoadingState />;

    return (
        <TransferForm
            key={userId}
            userId={userId}
        />
    );
}

function TransferForm({
    userId,
}: {
    userId: string;
}) {
    const [params] = useSearchParams();

    const queryClient = useQueryClient();

    // Restore saved transaction during initialization.

    const [recovery] = useState(() => {
        try {
            const saved = getPendingAttempt(userId);

            if (
                saved &&
                (
                    !["deposit", "withdraw", "transfer"].includes(saved.mode) ||
                    !accountIdSchema.safeParse(saved.accountId).success ||
                    !amountSchema.safeParse(saved.amount).success ||
                    typeof saved.key !== "string" ||
                    !/^[A-Za-z0-9_-]{8,128}$/.test(saved.key) ||
                    (
                        saved.mode === "transfer" &&
                        !accountIdSchema.safeParse(saved.destination).success
                    )
                )
            ) {
                throw new Error("Invalid recovery data");
            }

            return {
                attempt: saved,
                error: false,
            };
        } catch {
            return {
                attempt: null,
                error: true,
            };
        }
    });

    const [pendingAttempt, setPendingAttempt] =
        useState<TransactionAttempt | null>(
            recovery.attempt
        );

    const [storageError, setStorageError] =
        useState(recovery.error);

    const [mode, setMode] = useState<Mode>(
        recovery.attempt?.mode ??
        (
            params.get("mode") === "deposit"
                ? "deposit"
                : "transfer"
        )
    );

    const [accountId, setAccountId] = useState(
        recovery.attempt?.accountId ?? ""
    );

    const [destination, setDestination] = useState(
        recovery.attempt?.destination ?? ""
    );

    const [amount, setAmount] = useState(
        recovery.attempt?.amount ?? ""
    );

    const [reconciling, setReconciling] =
        useState(false);

    const accounts = useAccounts();

    const mutation = useTransactionMutation();

    const submitting = useRef(false);

    const pending = pendingAttempt !== null;

    const busy =
        mutation.isPending || reconciling;

    const formLocked =
        busy || pending || storageError;

    // Restore original request details.

    function restoreAttempt(
        attempt: TransactionAttempt
    ) {
        setPendingAttempt(attempt);
        setMode(attempt.mode);
        setAccountId(attempt.accountId);
        setDestination(attempt.destination);
        setAmount(attempt.amount);
    }

    // Clear recovery data only for the matching request.

    function clearRecovery(key: string) {
        const saved = getPendingAttempt(userId);

        if (saved && saved.key !== key) {
            restoreAttempt(saved);

            throw new Error(
                "Another pending transaction was detected"
            );
        }

        clearPendingAttempt(userId);

        setPendingAttempt(null);
    }

    // Refresh financial data after confirmation.

    async function completeTransaction(
        key: string,
        message: string
    ) {
        try {
            clearRecovery(key);
            setAmount("");
        } catch {
            setStorageError(true);

            toast.warning(
                "Transaction completed, but recovery data could not be cleared."
            );
        }

        await queryClient.invalidateQueries({
            queryKey: ["finledger", userId],
        });

        toast.success(message);
    }

    // Submit or retry a transaction.

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (
            submitting.current ||
            storageError ||
            busy
        ) {
            return;
        }

        const parsedAmount =
            amountSchema.safeParse(amount);

        if (!parsedAmount.success) {
            toast.error(
                parsedAmount.error.issues[0].message
            );

            return;
        }

        if (
            !accountIdSchema.safeParse(accountId).success
        ) {
            toast.error("Select a valid account");
            return;
        }

        const target = destination.trim();

        if (
            mode === "transfer" &&
            !accountIdSchema.safeParse(target).success
        ) {
            toast.error(
                "Enter a valid destination account ID"
            );

            return;
        }

        if (
            mode === "transfer" &&
            accountId.toLowerCase() === target.toLowerCase()
        ) {
            toast.error(
                "Source and destination must be different"
            );

            return;
        }

        const value = parsedAmount.data;

        const fingerprint = JSON.stringify({
            mode,
            accountId,
            destination:
                mode === "transfer" ? target : "",
            amount: value,
        });

        let current: TransactionAttempt;
        let isRetry: boolean;

        submitting.current = true;

        try {
            // Save the idempotency key before the API call.

            try {
                const existing = getPendingAttempt(userId);

                if (
                    pendingAttempt &&
                    (
                        !existing ||
                        existing.key !== pendingAttempt.key
                    )
                ) {
                    setStorageError(true);

                    toast.error(
                        "Recovery data changed. Reload the page before continuing."
                    );

                    return;
                }

                if (
                    existing &&
                    existing.fingerprint !== fingerprint
                ) {
                    restoreAttempt(existing);

                    toast.error(
                        "Resolve your previous transaction first."
                    );

                    return;
                }

                isRetry = existing !== null;

                current = existing ?? {
                    key: crypto.randomUUID(),
                    fingerprint,
                    mode,
                    accountId,
                    destination:
                        mode === "transfer" ? target : "",
                    amount: value,
                    createdAt: new Date().toISOString(),
                };

                savePendingAttempt(userId, current);

                setPendingAttempt(current);

            } catch {
                toast.error(
                    "Unable to save recovery data. Transaction not sent."
                );

                return;
            }

            // Execute the transaction.

            try {
                if (current.mode === "transfer") {
                    await mutation.mutateAsync({
                        mode: current.mode,
                        key: current.key,

                        payload: {
                            sourceAccountId: current.accountId,
                            destinationAccountId:
                                current.destination,
                            amount: current.amount,
                        },
                    });
                } else {
                    await mutation.mutateAsync({
                        mode: current.mode,
                        key: current.key,

                        payload: {
                            accountId: current.accountId,
                            amount: current.amount,
                        },
                    });
                }

            } catch (error) {
                // Only clear a definite rejection
                // of a previously unsubmitted request.

                if (
                    !isRetry &&
                    isDefiniteRejection(error)
                ) {
                    try {
                        clearRecovery(current.key);
                    } catch {
                        setStorageError(true);
                    }

                    toast.error(
                        getApiErrorMessage(error)
                    );

                } else {
                    toast.error(
                        `${getApiErrorMessage(error)}. ` +
                        "Transaction outcome is unresolved. " +
                        "Check status or retry the original request."
                    );
                }

                return;
            }

            await completeTransaction(
                current.key,
                "Demo transaction completed"
            );

        } finally {
            submitting.current = false;
        }
    }

    // Reconcile a previously submitted transaction.

    async function handleReconcile() {
        if (
            !pendingAttempt ||
            submitting.current ||
            storageError ||
            busy
        ) {
            return;
        }

        const current = pendingAttempt;

        submitting.current = true;
        setReconciling(true);

        try {
            const result =
                await transactionApi.reconcile(
                    current.key
                );

            if (result.status === "UNKNOWN") {
                toast.warning(
                    "Transaction outcome is still unknown. " +
                    "Retry using the original request."
                );

                return;
            }

            const tx = result.transaction;

            const expectedType =
                current.mode === "withdraw"
                    ? "WITHDRAWAL"
                    : current.mode.toUpperCase();

            const expectedSource =
                current.mode === "deposit"
                    ? null
                    : current.accountId.toLowerCase();

            const expectedDestination =
                current.mode === "withdraw"
                    ? null
                    : current.mode === "deposit"
                        ? current.accountId.toLowerCase()
                        : current.destination.toLowerCase();

            const expectedAmount = Math.round(
                Number(current.amount) * 100
            );

            // Verify that the recovered transaction
            // matches the original request.

            if (
                !tx ||
                tx.status !== "COMPLETED" ||
                tx.currency !== "INR" ||
                tx.type !== expectedType ||
                tx.amount !== expectedAmount ||
                (tx.sourceAccountId?.toLowerCase() ?? null) !==
                expectedSource ||
                (tx.destinationAccountId?.toLowerCase() ?? null) !==
                expectedDestination
            ) {
                toast.error(
                    "Transaction details do not match. " +
                    "Recovery data has been preserved."
                );

                return;
            }

            await completeTransaction(
                current.key,
                "Transaction successfully reconciled"
            );

        } catch (error) {
            toast.error(
                getApiErrorMessage(error)
            );

        } finally {
            submitting.current = false;
            setReconciling(false);
        }
    }

    // Account loading and error states.

    if (accounts.isPending && !pending) {
        return <LoadingState />;
    }

    if (accounts.isError && !pending) {
        return (
            <ErrorState
                retry={() => void accounts.refetch()}
            />
        );
    }

    const activeAccounts = (
        accounts.data ?? []
    ).filter(
        account => account.status === "ACTIVE"
    );

    const pendingAccountMissing =
        pending &&
        !activeAccounts.some(
            account =>
                (account.id ?? account._id) === accountId
        );

    return (
        <>
            <PageHeading
                title="Move money"
                description="Manage virtual funds in your FinLedger sandbox."
            />

            <Panel className="mx-auto max-w-2xl">

                {/* Storage error warning */}

                {storageError && (
                    <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm">

                        <p className="font-semibold text-red-500">
                            Transaction recovery unavailable
                        </p>

                        <p className="mt-2 text-muted">
                            Transactions are disabled until recovery
                            storage is available. Reload the page
                            and check your transaction history.
                        </p>

                    </div>
                )}

                {/* Pending transaction warning */}

                {pendingAttempt && !storageError && (
                    <div
                        role="status"
                        className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
                    >

                        <p className="font-semibold text-amber-600 dark:text-amber-400">
                            {busy
                                ? "Processing transaction"
                                : "Unresolved transaction detected"}
                        </p>

                        <p className="mt-2 leading-relaxed text-muted">
                            Your original transaction details and
                            idempotency key have been preserved.
                            Check its status or retry the same request
                            to avoid duplicate transactions.
                        </p>

                        <p className="mt-3 break-all font-mono text-xs text-muted">
                            Reference: {pendingAttempt.key}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                            Created:{" "}
                            {new Date(
                                pendingAttempt.createdAt
                            ).toLocaleString()}
                        </p>

                    </div>
                )}

                {/* Transaction mode selector */}

                <div className="mb-7 grid grid-cols-3 gap-2 rounded-xl bg-background p-1">

                    {(
                        ["deposit", "withdraw", "transfer"] as const
                    ).map(item => (
                        <button
                            key={item}
                            type="button"
                            disabled={formLocked}
                            onClick={() => setMode(item)}
                            className={`rounded-lg px-2 py-3 text-sm font-semibold capitalize transition disabled:cursor-not-allowed disabled:opacity-60 ${mode === item
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted"
                                }`}
                        >
                            {item}
                        </button>
                    ))}

                </div>

                {/* Transaction form */}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                >

                    <fieldset
                        disabled={formLocked}
                        className="space-y-6 disabled:opacity-70"
                    >

                        {/* Source account */}

                        <label className="block space-y-2">

                            <span className="text-sm font-semibold">
                                Select account
                            </span>

                            <select
                                required
                                value={accountId}
                                onChange={event =>
                                    setAccountId(event.target.value)
                                }
                                className={inputClass}
                            >

                                <option value="">
                                    Choose account
                                </option>

                                {pendingAccountMissing && (
                                    <option value={accountId}>
                                        Original transaction account
                                    </option>
                                )}

                                {activeAccounts.map(account => (
                                    <option
                                        key={account.id ?? account._id}
                                        value={account.id ?? account._id}
                                    >
                                        {account.accountType} ·{" "}
                                        {account.accountNumber.slice(-4)}
                                        {" — "}
                                        {formatCurrency(account.balance)}
                                    </option>
                                ))}

                            </select>

                        </label>

                        {/* Destination account */}

                        {mode === "transfer" && (
                            <label className="block space-y-2">

                                <span className="text-sm font-semibold">
                                    Destination account ID
                                </span>

                                <input
                                    required
                                    value={destination}
                                    onChange={event =>
                                        setDestination(event.target.value)
                                    }
                                    placeholder="Enter simulated account ID"
                                    className={inputClass}
                                />

                            </label>
                        )}

                        {/* Transaction amount */}

                        <label className="block space-y-2">

                            <span className="text-sm font-semibold">
                                Amount (virtual INR)
                            </span>

                            <input
                                required
                                inputMode="decimal"
                                value={amount}
                                onChange={event =>
                                    setAmount(event.target.value)
                                }
                                placeholder="0.00"
                                className={`${inputClass} text-2xl font-bold`}
                            />

                        </label>

                    </fieldset>

                    {/* Sandbox disclaimer */}

                    <div className="rounded-xl border border-border bg-background p-4 text-xs leading-relaxed text-muted">

                        All transactions use simulated funds.
                        Pending requests are preserved across page
                        refreshes to prevent accidental duplicate
                        transactions.

                    </div>

                    {/* Submit / Retry button */}

                    <button
                        type="submit"
                        disabled={
                            busy ||
                            storageError ||
                            (!pending && !activeAccounts.length)
                        }
                        className={`${buttonClass} w-full capitalize`}
                    >

                        {mutation.isPending
                            ? "Processing..."
                            : reconciling
                                ? "Checking status..."
                                : pending
                                    ? "Retry original transaction"
                                    : `Confirm ${mode}`}

                    </button>

                    {/* Reconciliation button */}

                    {pendingAttempt && (
                        <button
                            type="button"
                            onClick={() =>
                                void handleReconcile()
                            }
                            disabled={
                                busy || storageError
                            }
                            className="w-full rounded-xl border border-border px-4 py-3 text-sm font-semibold transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
                        >

                            {reconciling
                                ? "Checking transaction..."
                                : "Check transaction status"}

                        </button>
                    )}

                </form>

            </Panel>
        </>
    );
}
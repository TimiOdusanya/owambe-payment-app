"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import type { WalletTransaction, BankItem } from "@/types";

type PurposeFilter = "all" | "media" | "wishlist" | "gift";

interface EventItem {
  _id: string;
  name?: string;
  title?: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const [eventId, setEventId] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<PurposeFilter>("all");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawToOther, setWithdrawToOther] = useState(false);
  const [otherBankCode, setOtherBankCode] = useState("");
  const [otherAccountNumber, setOtherAccountNumber] = useState("");
  const [otherAccountName, setOtherAccountName] = useState("");
  const [withdrawError, setWithdrawError] = useState("");
  const [withdrawSuccess, setWithdrawSuccess] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!token && !localStorage.getItem("owambe_token"))
      router.replace("/admin/login");
  }, [token, router]);

  const { data: eventsResponse } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => {
      const { data } = await api.get<{ events?: EventItem[] } | EventItem[]>(
        "/events",
      );
      if (Array.isArray(data)) return data;
      return (data as { events?: EventItem[] }).events ?? [];
    },
    enabled:
      !!token ||
      (typeof window !== "undefined" && !!localStorage.getItem("owambe_token")),
  });

  const events = Array.isArray(eventsResponse) ? eventsResponse : [];
  const selectedEventId =
    eventId || (events[0] as EventItem | undefined)?._id || "";

  const { data: walletData, isLoading: walletLoading } = useQuery({
    queryKey: ["wallet", selectedEventId],
    queryFn: async () => {
      const { data } = await api.get<{
        balance: number;
        currency: string;
        can_withdraw: boolean;
      }>(`/payment/wallet/${selectedEventId}`);
      return data;
    },
    enabled: !!selectedEventId,
  });

  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ["wallet-transactions", selectedEventId],
    queryFn: async () => {
      const { data } = await api.get<{
        transactions: WalletTransaction[];
        balance: number;
        totalCount: number;
      }>(`/payment/wallet/${selectedEventId}/transactions?limit=100`);
      return data;
    },
    enabled: !!selectedEventId,
  });

  const { data: banksData } = useQuery({
    queryKey: ["banks"],
    queryFn: async () => {
      const { data } = await api.get<BankItem[]>(`/payment/banks?country=NG`);
      return Array.isArray(data) ? data : [];
    },
    enabled: withdrawToOther,
  });

  const banks = Array.isArray(banksData) ? banksData : [];
  const transactions = txData?.transactions ?? [];
  const filteredTx =
    purposeFilter === "all"
      ? transactions
      : transactions.filter((t) => t.purpose === purposeFilter);

  const withdrawMutation = useMutation({
    mutationFn: async (payload: {
      amount: number;
      bankCode?: string;
      accountNumber?: string;
      accountName?: string;
    }) => {
      const { data } = await api.post(
        `/payment/wallet/${selectedEventId}/withdraw`,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      setWithdrawSuccess("Withdrawal initiated.");
      setWithdrawAmount("");
      setWithdrawToOther(false);
      setOtherBankCode("");
      setOtherAccountNumber("");
      setOtherAccountName("");
      setWithdrawError("");
      queryClient.invalidateQueries({ queryKey: ["wallet", selectedEventId] });
      queryClient.invalidateQueries({
        queryKey: ["wallet-transactions", selectedEventId],
      });
    },
    onError: (err: unknown) => {
      const msg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : "Withdrawal failed";
      setWithdrawError(String(msg));
    },
  });

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError("");
    setWithdrawSuccess("");
    const amount = Number(withdrawAmount);
    if (!amount || amount <= 0) {
      setWithdrawError("Enter a valid amount.");
      return;
    }
    if (withdrawToOther) {
      if (!otherBankCode || !otherAccountNumber || !otherAccountName) {
        setWithdrawError(
          "Bank, account number and account name are required for transfer to another account.",
        );
        return;
      }
      withdrawMutation.mutate({
        amount,
        bankCode: otherBankCode,
        accountNumber: otherAccountNumber,
        accountName: otherAccountName,
      });
    } else {
      withdrawMutation.mutate({ amount });
    }
  };

  if (
    !token &&
    typeof window !== "undefined" &&
    !localStorage.getItem("owambe_token")
  ) {
    return (
      <div className="p-8">
        <p className="text-slate-600">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center gap-4">
        <Link href="/admin" className="text-violet-600 hover:underline">
          ← Admin
        </Link>
        <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-700">
          Event
        </label>
        <select
          value={selectedEventId}
          onChange={(e) => setEventId(e.target.value)}
          className="mt-1 rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
        >
          {events.length === 0 && (
            <option value="">No events (create one via Postman)</option>
          )}
          {events.map((ev) => (
            <option key={ev._id} value={ev._id}>
              {(ev as EventItem).name ?? (ev as EventItem).title ?? ev._id}
            </option>
          ))}
        </select>
      </div>

      {selectedEventId && (
        <>
          <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Wallet balance
            </h2>
            {walletLoading ? (
              <p className="text-slate-500">Loading...</p>
            ) : (
              <>
                <p className="text-2xl font-bold text-slate-900">
                  ₦{(walletData?.balance ?? 0).toLocaleString()}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {walletData?.can_withdraw
                    ? "You can withdraw to your event account or another account."
                    : "Add event bank account to enable withdrawals."}
                </p>
              </>
            )}
          </section>

          <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Withdraw
            </h2>
            <form onSubmit={handleWithdraw} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Amount (NGN)
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  placeholder="e.g. 5000"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={withdrawToOther}
                  onChange={(e) => setWithdrawToOther(e.target.checked)}
                  className="rounded border-slate-300 text-violet-600"
                />
                <span className="text-sm text-slate-700">
                  Send to another account (not event account)
                </span>
              </label>
              {withdrawToOther && (
                <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-1">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Bank
                    </label>
                    <select
                      value={otherBankCode}
                      onChange={(e) => setOtherBankCode(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    >
                      <option value="">Select bank</option>
                      {banks.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Account number
                    </label>
                    <input
                      type="text"
                      value={otherAccountNumber}
                      onChange={(e) => setOtherAccountNumber(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      placeholder="10 digits"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Account name
                    </label>
                    <input
                      type="text"
                      value={otherAccountName}
                      onChange={(e) => setOtherAccountName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      placeholder="As shown by bank"
                    />
                  </div>
                </div>
              )}
              {withdrawError && (
                <p className="text-sm text-red-600">{withdrawError}</p>
              )}
              {withdrawSuccess && (
                <p className="text-sm text-green-600">{withdrawSuccess}</p>
              )}
              <button
                type="submit"
                disabled={
                  withdrawMutation.isPending || !walletData?.can_withdraw
                }
                className="rounded-lg bg-violet-600 px-6 py-2 font-medium text-white hover:bg-violet-700 disabled:opacity-50"
              >
                {withdrawMutation.isPending
                  ? "Processing..."
                  : withdrawToOther
                    ? "Send to this account"
                    : "Withdraw to event account"}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Transactions
            </h2>
            <div className="mb-4 flex flex-wrap gap-2">
              {(["all", "media", "wishlist", "gift"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPurposeFilter(p)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
                    purposeFilter === p
                      ? "bg-violet-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            {txLoading ? (
              <p className="text-slate-500">Loading transactions...</p>
            ) : filteredTx.length === 0 ? (
              <p className="text-slate-500">No transactions.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="pb-2 pr-4">Date</th>
                      <th className="pb-2 pr-4">Type</th>
                      <th className="pb-2 pr-4">Purpose</th>
                      <th className="pb-2 pr-4">Amount</th>
                      <th className="pb-2 pr-4">From / Ref</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTx.map((t) => (
                      <tr key={t._id} className="border-b border-slate-100">
                        <td className="py-2 pr-4 text-slate-600">
                          {t.createdAt
                            ? new Date(t.createdAt).toLocaleString()
                            : "—"}
                        </td>
                        <td className="py-2 pr-4 capitalize">
                          {t.type?.replace("_", " ") ?? "—"}
                        </td>
                        <td className="py-2 pr-4 capitalize">
                          {t.purpose ?? "—"}
                        </td>
                        <td className="py-2 pr-4 font-medium">
                          {t.type === "transfer_out" ? "-" : ""}₦
                          {Number(t.amount).toLocaleString()}
                        </td>
                        <td className="py-2 pr-4 text-slate-600">
                          {t.type === "payment_in"
                            ? [t.guestName, t.guestEmail]
                                .filter(Boolean)
                                .join(" · ") ||
                              t.reference ||
                              "—"
                            : t.reference || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

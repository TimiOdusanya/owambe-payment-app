"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePaymentStore } from "@/stores/paymentStore";
import type { InitiateResponse } from "@/types";

type PaymentMethod = "card" | "bank_transfer";

export default function GuestPaymentPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;
  const pending = usePaymentStore((s) => s.pending);
  const setPending = usePaymentStore((s) => s.setPending);
  const setTxRef = usePaymentStore((s) => s.setTxRef);
  const setFlwRef = usePaymentStore((s) => s.setFlwRef);

  const [email, setEmail] = useState("");
  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryMonth, setExpiryMonth] = useState("");
  const [expiryYear, setExpiryYear] = useState("");
  const [cvv, setCvv] = useState("");
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [initiateResult, setInitiateResult] = useState<InitiateResponse | null>(
    null,
  );
  const [flwRefForOtp, setFlwRefForOtp] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!pending || pending.eventId !== eventId) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <p className="text-slate-600">No payment in progress.</p>
        <Link
          href={`/guest/${eventId}`}
          className="mt-4 inline-block text-violet-600 hover:underline"
        >
          Back to event
        </Link>
      </div>
    );
  }

  const body: Record<string, unknown> = {
    eventId,
    purpose: pending.purpose,
    email,
    fullname,
    phone_number: phone || undefined,
    method,
  };
  if (pending.purpose === "media" && pending.mediaIds)
    body.mediaIds = pending.mediaIds;
  if (pending.purpose === "wishlist" && pending.wishlistId)
    body.wishlistId = pending.wishlistId;
  if (pending.purpose === "gift" && pending.amount != null)
    body.amount = pending.amount;
  if (method === "card") {
    body.card_number = cardNumber.replace(/\s/g, "");
    body.expiry_month = expiryMonth;
    body.expiry_year = expiryYear;
    body.cvv = cvv;
  }

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { ...body };
      if (method === "card" && typeof window !== "undefined") {
        payload.redirect_url = `${window.location.origin}/guest/${eventId}/payment/return`;
      }
      const { data } = await api.post<InitiateResponse>(
        "/payment/initiate",
        payload,
      );
      setInitiateResult(data);
      if (
        (data.next_action === "otp" || data.next_action === "pending") &&
        data.flw_ref
      ) {
        setFlwRefForOtp(data.flw_ref);
        setFlwRef(data.flw_ref);
      }
      if (data.next_action === "pin") {
        setPin("");
      }
      if (data.tx_ref) setTxRef(data.tx_ref);
      if (data.redirect_url) {
        if (typeof window !== "undefined" && email)
          sessionStorage.setItem(`owambe_guest_email_${eventId}`, email);
        window.location.href = data.redirect_url;
        return;
      }
      if (data.next_action === "completed") {
        setSuccess(true);
        setPending(null);
        if (typeof window !== "undefined" && email)
          sessionStorage.setItem(`owambe_guest_email_${eventId}`, email);
      }
      if (
        data.next_action === "bank_transfer" &&
        typeof window !== "undefined"
      ) {
        if (email)
          sessionStorage.setItem(`owambe_guest_email_${eventId}`, email);
        if (data.tx_ref)
          sessionStorage.setItem(
            `owambe_pending_tx_ref_${eventId}`,
            data.tx_ref,
          );
      }
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : "Failed to initiate payment";
      setError(String(msg));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h2 className="text-xl font-bold text-green-700">Payment successful</h2>
        <p className="mt-2 text-slate-600">Thank you for your payment.</p>
        <Link
          href={`/guest/${eventId}`}
          className="mt-6 inline-block rounded-lg bg-violet-600 px-6 py-2 text-white hover:bg-violet-700"
        >
          Back to event
        </Link>
      </div>
    );
  }

  const showPinStep = initiateResult?.next_action === "pin";
  const showOtpStep =
    initiateResult?.next_action === "otp" ||
    initiateResult?.next_action === "pending";
  const flwRefToUse = flwRefForOtp ?? initiateResult?.flw_ref ?? "";
  const txRefToUse = initiateResult?.tx_ref ?? "";
  const purchaseId = initiateResult?.purchase_id;

  if (showPinStep && purchaseId) {
    return (
      <div className="mx-auto max-w-md p-8">
        <h2 className="text-xl font-bold text-slate-800">Enter card PIN</h2>
        <p className="mt-1 text-sm text-slate-600">
          {initiateResult?.message ?? "Enter your card PIN to continue."}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Test mode: use PIN <strong>3310</strong>.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pin.trim()) return;
            setError("");
            setLoading(true);
            api
              .post<InitiateResponse>("/payment/submit-pin", {
                purchase_id: purchaseId,
                pin: pin.trim(),
              })
              .then(({ data }) => {
                setInitiateResult(data);
                if (data.flw_ref) {
                  setFlwRefForOtp(data.flw_ref);
                  setFlwRef(data.flw_ref);
                }
              })
              .catch((err: unknown) => {
                const msg =
                  err && typeof err === "object" && "response" in err
                    ? (err as { response?: { data?: { message?: string } } })
                        .response?.data?.message
                    : "PIN submission failed";
                setError(String(msg));
              })
              .finally(() => setLoading(false));
          }}
          className="mt-6 space-y-4"
        >
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) =>
              setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="Card PIN"
            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            maxLength={6}
            autoFocus
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading || !pin.trim()}
            className="w-full rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {loading ? "Verifying PIN..." : "Continue"}
          </button>
        </form>
        <Link
          href={`/guest/${eventId}`}
          className="mt-4 block text-center text-violet-600 hover:underline"
        >
          Cancel
        </Link>
      </div>
    );
  }

  if (showOtpStep) {
    return (
      <div className="mx-auto max-w-md p-8">
        <h2 className="text-xl font-bold text-slate-800">Enter OTP</h2>
        <p className="mt-1 text-sm text-slate-600">
          {initiateResult?.message ?? "Check your phone for the OTP."}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Test mode: use OTP <strong>123456</strong> (or 12345).
        </p>
        {flwRefToUse ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!otp.trim()) return;
              setError("");
              setLoading(true);
              api
                .post("/payment/validate", {
                  flw_ref: flwRefToUse,
                  otp: otp.trim(),
                })
                .then(() => {
                  setSuccess(true);
                  setPending(null);
                  if (typeof window !== "undefined" && email)
                    sessionStorage.setItem(
                      `owambe_guest_email_${eventId}`,
                      email,
                    );
                })
                .catch((err: unknown) => {
                  const msg =
                    err && typeof err === "object" && "response" in err
                      ? (err as { response?: { data?: { message?: string } } })
                          .response?.data?.message
                      : "Invalid OTP";
                  setError(String(msg));
                })
                .finally(() => setLoading(false));
            }}
            className="mt-6 space-y-4"
          >
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="e.g. 123456"
              className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              maxLength={8}
              autoFocus
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading || !otp.trim()}
              className="w-full rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">
              No payment reference was returned. You can check if the payment
              completed (e.g. in test mode it may complete automatically).
            </p>
            <button
              type="button"
              disabled={loading || !txRefToUse}
              onClick={() => {
                if (!txRefToUse) return;
                setError("");
                setLoading(true);
                api
                  .get(`/payment/verify/${encodeURIComponent(txRefToUse)}`)
                  .then(({ data }) => {
                    if (data?.success) {
                      setSuccess(true);
                      setPending(null);
                      if (typeof window !== "undefined" && email)
                        sessionStorage.setItem(
                          `owambe_guest_email_${eventId}`,
                          email,
                        );
                    } else {
                      setError(
                        data?.message ??
                          "Payment not completed yet. Try again in a moment.",
                      );
                    }
                  })
                  .catch(() =>
                    setError("Could not check payment status. Try again."),
                  )
                  .finally(() => setLoading(false));
              }}
              className="w-full rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {loading ? "Checking..." : "Check payment status"}
            </button>
          </div>
        )}
        <Link
          href={`/guest/${eventId}`}
          className="mt-4 block text-center text-violet-600 hover:underline"
        >
          Cancel
        </Link>
      </div>
    );
  }

  if (
    initiateResult?.next_action === "bank_transfer" &&
    initiateResult.bank_account
  ) {
    const ba = initiateResult.bank_account;
    return (
      <div className="mx-auto max-w-md p-8">
        <h2 className="text-xl font-bold text-slate-800">Bank transfer</h2>
        <p className="mt-2 text-slate-600">
          Pay the amount below to this account:
        </p>
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-sm">
          <p>
            <strong>Bank:</strong> {ba.bank_name}
          </p>
          <p>
            <strong>Account number:</strong> {ba.account_number}
          </p>
          <p>
            <strong>Amount:</strong> ₦{Number(ba.amount).toLocaleString()}
          </p>
          {ba.note && (
            <p>
              <strong>Note:</strong> {ba.note}
            </p>
          )}
        </div>
        <p className="mt-4 text-sm text-slate-500">
          After paying, payment will be confirmed via webhook (or use Verify in
          backend).
        </p>
        <Link
          href={`/guest/${eventId}`}
          className="mt-6 inline-block rounded-lg bg-violet-600 px-6 py-2 text-white hover:bg-violet-700"
        >
          Back to event
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md p-8">
      <div className="mb-6">
        <Link
          href={`/guest/${eventId}`}
          className="text-violet-600 hover:underline"
        >
          ← Back
        </Link>
        <h1 className="mt-2 text-xl font-bold text-slate-800">Payment</h1>
        <p className="text-slate-600">{pending.description}</p>
        <p className="font-semibold text-slate-800">
          ₦{pending.totalAmount.toLocaleString()}
        </p>
      </div>

      <form onSubmit={handleInitiate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Email *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Full name *
          </label>
          <input
            type="text"
            value={fullname}
            onChange={(e) => setFullname(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Phone (optional)
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Payment method
          </label>
          <div className="mt-2 flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="method"
                checked={method === "card"}
                onChange={() => setMethod("card")}
                className="text-violet-600"
              />
              Card
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="method"
                checked={method === "bank_transfer"}
                onChange={() => setMethod("bank_transfer")}
                className="text-violet-600"
              />
              Bank transfer
            </label>
          </div>
        </div>

        {method === "card" && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Card number
              </label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) =>
                  setCardNumber(e.target.value.replace(/\D/g, "").slice(0, 16))
                }
                placeholder="5531886652950000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 font-mono focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                maxLength={19}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Month
                </label>
                <input
                  type="text"
                  value={expiryMonth}
                  onChange={(e) =>
                    setExpiryMonth(
                      e.target.value.replace(/\D/g, "").slice(0, 2),
                    )
                  }
                  placeholder="09"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  maxLength={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Year
                </label>
                <input
                  type="text"
                  value={expiryYear}
                  onChange={(e) =>
                    setExpiryYear(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="32"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  maxLength={4}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  CVV
                </label>
                <input
                  type="text"
                  value={cvv}
                  onChange={(e) =>
                    setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="123"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  maxLength={4}
                />
              </div>
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {loading
            ? "Processing..."
            : "Pay ₦" + pending.totalAmount.toLocaleString()}
        </button>
      </form>
    </div>
  );
}

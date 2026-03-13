"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePaymentStore } from "@/stores/paymentStore";

export default function PaymentReturnPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const eventId = params.eventId as string;
  const txRef = searchParams.get("tx_ref");
  const setPending = usePaymentStore((s) => s.setPending);
  const [status, setStatus] = useState<
    "checking" | "success" | "failed" | "error"
  >("checking");
  const [message, setMessage] = useState("");

  const verify = useCallback(async () => {
    if (!txRef) {
      setStatus("error");
      setMessage("Missing tx_ref");
      return;
    }
    try {
      const { data } = await api.get<{ success?: boolean; message?: string }>(
        `/payment/verify/${encodeURIComponent(txRef)}`,
      );
      if (data.success) {
        setStatus("success");
        setPending(null);
      } else {
        setStatus("failed");
        setMessage(data.message || "Payment could not be verified.");
      }
    } catch {
      setStatus("error");
      setMessage("Verification request failed.");
    }
  }, [txRef, setPending]);

  useEffect(() => {
    verify();
  }, [verify]);

  if (status === "checking") {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <p className="text-slate-600">Verifying your payment...</p>
      </div>
    );
  }

  if (status === "success") {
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

  return (
    <div className="mx-auto max-w-md p-8 text-center">
      <h2 className="text-xl font-bold text-amber-700">Payment status</h2>
      <p className="mt-2 text-slate-600">{message}</p>
      <Link
        href={`/guest/${eventId}`}
        className="mt-6 inline-block rounded-lg bg-violet-600 px-6 py-2 text-white hover:bg-violet-700"
      >
        Back to event
      </Link>
    </div>
  );
}

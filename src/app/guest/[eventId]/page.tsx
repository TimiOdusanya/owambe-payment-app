"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { GuestMediaItem, WishlistItem } from "@/types";
import { usePaymentStore } from "@/stores/paymentStore";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";

const GUEST_EMAIL_KEY = (eventId: string) => `owambe_guest_email_${eventId}`;
const PENDING_TX_REF_KEY = (eventId: string) =>
  `owambe_pending_tx_ref_${eventId}`;

type Tab = "media" | "wishlist" | "gift";

export default function GuestEventPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const eventId = params.eventId as string;
  const [tab, setTab] = useState<Tab>("media");
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [selectedWishlistId, setSelectedWishlistId] = useState<string | null>(
    null,
  );
  const [giftAmount, setGiftAmount] = useState("");
  const [guestEmail, setGuestEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const setPending = usePaymentStore((s) => s.setPending);
  const verifiedTxRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && eventId)
      setGuestEmail(sessionStorage.getItem(GUEST_EMAIL_KEY(eventId)));
  }, [eventId]);

  // After bank transfer, verify payment on the backend we're hitting so purchase is completed and media shows as purchased
  useEffect(() => {
    if (!eventId || typeof window === "undefined") return;
    const txRef = sessionStorage.getItem(PENDING_TX_REF_KEY(eventId));
    if (!txRef || verifiedTxRef.current === txRef) return;
    verifiedTxRef.current = txRef;
    api
      .get(`/payment/verify/${encodeURIComponent(txRef)}`)
      .then((res) => {
        if (res.data?.success) {
          sessionStorage.removeItem(PENDING_TX_REF_KEY(eventId));
          queryClient.invalidateQueries({ queryKey: ["guest-media", eventId] });
          queryClient.invalidateQueries({
            queryKey: ["guest-wishlist", eventId],
          });
        }
      })
      .catch(() => {});
  }, [eventId, queryClient]);

  const applyEmail = () => {
    const trimmed = emailInput.trim();
    if (!trimmed) return;
    if (typeof window !== "undefined" && eventId) {
      sessionStorage.setItem(GUEST_EMAIL_KEY(eventId), trimmed);
      setGuestEmail(trimmed);
    }
  };

  const { data: mediaData, isLoading: mediaLoading } = useQuery({
    queryKey: ["guest-media", eventId, guestEmail ?? ""],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (guestEmail) params.set("email", guestEmail);
      const url = `/guest-media/${eventId}${params.toString() ? `?${params}` : ""}`;
      const { data } = await api.get<{ media: GuestMediaItem[] }>(url);
      return data;
    },
    enabled: !!eventId,
  });

  const { data: wishlistData, isLoading: wishlistLoading } = useQuery({
    queryKey: ["guest-wishlist", eventId],
    queryFn: async () => {
      const { data } = await api.get<{ items: WishlistItem[] }>(
        `/guest-wishlist/${eventId}`,
      );
      return data;
    },
    enabled: !!eventId,
  });

  const media = mediaData?.media ?? [];
  const wishlistItems = wishlistData?.items ?? [];
  const purchasableMedia = media.filter((m) => m.price > 0 && !m.purchased);
  const purchasableWishlist = wishlistItems.filter((w) => !w.purchased);

  const handleProceedMedia = () => {
    const toPay = purchasableMedia.filter((m) =>
      selectedMediaIds.includes(m._id),
    );
    if (toPay.length === 0) return;
    const total = toPay.reduce((s, m) => s + m.price, 0);
    setPending({
      eventId,
      purpose: "media",
      mediaIds: toPay.map((m) => m._id),
      totalAmount: total,
      description: `Media: ${toPay.map((m) => m.title).join(", ")}`,
    });
    router.push(`/guest/${eventId}/payment`);
  };

  const handleProceedWishlist = () => {
    if (!selectedWishlistId) return;
    const item = purchasableWishlist.find((w) => w._id === selectedWishlistId);
    if (!item) return;
    setPending({
      eventId,
      purpose: "wishlist",
      wishlistId: selectedWishlistId,
      totalAmount: item.price,
      description: `Wishlist: ${item.name}`,
    });
    router.push(`/guest/${eventId}/payment`);
  };

  const handleProceedGift = () => {
    const amount = Number(giftAmount);
    if (!amount || amount <= 0) return;
    setPending({
      eventId,
      purpose: "gift",
      amount,
      totalAmount: amount,
      description: `Gift: ₦${amount.toLocaleString()}`,
    });
    router.push(`/guest/${eventId}/payment`);
  };

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-center gap-4">
        <Link href="/guest" className="text-violet-600 hover:underline">
          ← Back
        </Link>
        <h1 className="text-xl font-bold text-slate-800">Event: {eventId}</h1>
      </div>

      <div className="mb-6 flex gap-2 border-b border-slate-200">
        {(["media", "wishlist", "gift"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2 font-medium capitalize ${
              tab === t
                ? "border-violet-600 text-violet-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "media" && (
        <div className="space-y-4">
          {!guestEmail ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-800">
                Enter your email to see your purchased media
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="email@example.com"
                  className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={applyEmail}
                  className="rounded bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700"
                >
                  Apply
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              Viewing as <strong>{guestEmail}</strong> — purchased items are
              marked below.
            </p>
          )}
          {mediaLoading ? (
            <p className="text-slate-500">Loading media...</p>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Select media to purchase (price &gt; 0, not yet purchased).
              </p>
              <ul className="space-y-2">
                {purchasableMedia.map((m) => (
                  <li
                    key={m._id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedMediaIds.includes(m._id)}
                        onChange={(e) =>
                          setSelectedMediaIds((prev) =>
                            e.target.checked
                              ? [...prev, m._id]
                              : prev.filter((id) => id !== m._id),
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-violet-600"
                      />
                      <span className="font-medium">{m.title}</span>
                      <span className="text-slate-500">
                        ₦{m.price?.toLocaleString()}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              {media.filter((m) => m.price > 0 && m.purchased).length > 0 && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                  <p className="text-sm font-medium text-green-800">
                    Your purchases
                  </p>
                  <ul className="mt-1 list-inside list-disc text-sm text-green-700">
                    {media
                      .filter((m) => m.price > 0 && m.purchased)
                      .map((m) => (
                        <li key={m._id}>{m.title}</li>
                      ))}
                  </ul>
                </div>
              )}
              {purchasableMedia.length === 0 &&
                media.filter((m) => m.price > 0 && m.purchased).length ===
                  0 && <p className="text-slate-500">No purchasable media.</p>}
              <button
                onClick={handleProceedMedia}
                disabled={selectedMediaIds.length === 0}
                className="rounded-lg bg-violet-600 px-6 py-2 font-medium text-white disabled:opacity-50 hover:bg-violet-700 disabled:hover:bg-violet-600"
              >
                Proceed to payment ({selectedMediaIds.length} selected)
              </button>
            </>
          )}
        </div>
      )}

      {tab === "wishlist" && (
        <div className="space-y-4">
          {wishlistLoading ? (
            <p className="text-slate-500">Loading wishlist...</p>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Pick one wishlist item to purchase (already purchased are
                hidden).
              </p>
              <ul className="space-y-2">
                {purchasableWishlist.map((w) => (
                  <li
                    key={w._id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="radio"
                        name="wishlist"
                        checked={selectedWishlistId === w._id}
                        onChange={() => setSelectedWishlistId(w._id)}
                        className="h-4 w-4 border-slate-300 text-violet-600"
                      />
                      <span className="font-medium">{w.name}</span>
                      <span className="text-slate-500">
                        ₦{w.price?.toLocaleString()}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              {purchasableWishlist.length === 0 && (
                <p className="text-slate-500">No unpurchased wishlist items.</p>
              )}
              <button
                onClick={handleProceedWishlist}
                disabled={!selectedWishlistId}
                className="rounded-lg bg-violet-600 px-6 py-2 font-medium text-white disabled:opacity-50 hover:bg-violet-700 disabled:hover:bg-violet-600"
              >
                Proceed to payment
              </button>
            </>
          )}
        </div>
      )}

      {tab === "gift" && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Gift the event (any amount).</p>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Amount (NGN)
            </label>
            <input
              type="number"
              min="1"
              value={giftAmount}
              onChange={(e) => setGiftAmount(e.target.value)}
              placeholder="e.g. 5000"
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
          </div>
          <button
            onClick={handleProceedGift}
            disabled={!giftAmount || Number(giftAmount) <= 0}
            className="rounded-lg bg-violet-600 px-6 py-2 font-medium text-white disabled:opacity-50 hover:bg-violet-700 disabled:hover:bg-violet-600"
          >
            Proceed to payment
          </button>
        </div>
      )}
    </div>
  );
}

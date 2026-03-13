import { create } from "zustand";
import type { PaymentPurpose } from "@/types";

interface PendingPayment {
  eventId: string;
  purpose: PaymentPurpose;
  mediaIds?: string[];
  wishlistId?: string;
  amount?: number;
  totalAmount: number;
  description: string;
}

interface PaymentState {
  pending: PendingPayment | null;
  setPending: (p: PendingPayment | null) => void;
  txRef: string | null;
  setTxRef: (ref: string | null) => void;
  flwRef: string | null;
  setFlwRef: (ref: string | null) => void;
}

export const usePaymentStore = create<PaymentState>((set) => ({
  pending: null,
  setPending: (pending) => set({ pending }),
  txRef: null,
  setTxRef: (txRef) => set({ txRef }),
  flwRef: null,
  setFlwRef: (flwRef) => set({ flwRef }),
}));

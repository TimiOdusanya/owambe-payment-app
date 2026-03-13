export type PaymentPurpose = "media" | "wishlist" | "gift";
export type PaymentMethod = "card" | "bank_transfer";

export interface GuestMediaItem {
  _id: string;
  title: string;
  type: string;
  description?: string;
  price: number;
  purchased: boolean;
  has_access: boolean;
  media: Array<{ name?: string; link?: string }>;
  media_count: number;
}

export interface WishlistItem {
  _id: string;
  name: string;
  price: number;
  description?: string;
  purchased: boolean;
  purchasedAt?: string;
  purchasedBy?: { guestEmail?: string; guestName?: string };
}

export interface WalletTransaction {
  _id: string;
  eventId: string;
  type: "payment_in" | "transfer_out" | "adjustment";
  amount: number;
  balanceAfter: number | null;
  reference: string | null;
  purpose: "media" | "wishlist" | "gift";
  guestId: string | null;
  guestEmail: string | null;
  guestName: string | null;
  guestPhone: string | null;
  description: string | null;
  createdAt: string;
}

export interface InitiateResponse {
  success: boolean;
  next_action: "otp" | "pin" | "redirect" | "bank_transfer" | "completed" | "pending";
  message?: string;
  flw_ref?: string;
  tx_ref?: string;
  purchase_id?: string;
  redirect_url?: string;
  bank_account?: {
    account_number: string;
    bank_name: string;
    amount: number;
    note?: string;
  };
}

export interface BankItem {
  code: string;
  name: string;
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import Link from "next/link";

export default function AdminPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = localStorage.getItem("owambe_token");
    if (!t && !token) {
      router.replace("/admin/login");
    }
  }, [token, router]);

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
    <div className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold text-slate-800">Admin</h1>
      <p className="mt-2 text-slate-600">
        Choose an event to view wallet, transactions, and withdraw.
      </p>
      <Link
        href="/admin/dashboard"
        className="mt-6 inline-block rounded-lg bg-violet-600 px-6 py-2 font-medium text-white hover:bg-violet-700"
      >
        Go to dashboard
      </Link>
      <div className="mt-6">
        <Link
          href="/admin/login"
          className="text-sm text-slate-500 hover:underline"
        >
          Re-login
        </Link>
      </div>
    </div>
  );
}

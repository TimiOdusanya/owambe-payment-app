"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function GuestEntryPage() {
  const [eventId, setEventId] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = eventId.trim();
    if (id) router.push(`/guest/${id}`);
  };

  return (
    <div className="mx-auto max-w-md p-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">Guest</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Event ID
        </label>
        <input
          type="text"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          placeholder="Paste event ID (e.g. from Postman)"
          className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
          required
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-violet-600 py-2 font-medium text-white hover:bg-violet-700"
        >
          Continue
        </button>
      </form>
      <p className="mt-4 text-sm text-slate-500">
        Get event ID from your backend (e.g. GET /api/v1/events when logged in
        as admin, or from MongoDB).
      </p>
    </div>
  );
}

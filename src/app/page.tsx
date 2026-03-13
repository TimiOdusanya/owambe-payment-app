import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <h1 className="text-3xl font-bold text-slate-800">Owambe Payment</h1>
      <p className="text-slate-600">Choose a flow to test</p>
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          href="/guest"
          className="rounded-xl bg-violet-600 px-8 py-4 text-center font-medium text-white shadow hover:bg-violet-700"
        >
          Guest (media, wishlist, gift)
        </Link>
        <Link
          href="/admin"
          className="rounded-xl border-2 border-violet-600 px-8 py-4 text-center font-medium text-violet-600 hover:bg-violet-50"
        >
          Admin (wallet, transactions, withdraw)
        </Link>
      </div>
    </div>
  );
}

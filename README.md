# Owambe Payment (test frontend)

Next.js app to test payment flows against the Owambe backend: **guest** (media, wishlist, gift + payment) and **admin** (wallet, transactions, withdraw).

## Stack

- Next.js, TypeScript, Tailwind CSS
- React Query, Axios, Zustand

## Setup

```bash
npm install
```

Create `.env.local` if your backend is not on `http://localhost:4000`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8081
```

(Backend default port in the repo is often `8081`; adjust to match your backend.)

## Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or the port shown in the terminal).

## Flows

1. **Guest** – From home, click “Guest”. Enter an **Event ID** (e.g. from MongoDB or from admin events list). Then:
   - **Media**: list media, select one or more, proceed to payment.
   - **Wishlist**: list unpurchased wishlist items, select one, proceed to payment.
   - **Gift**: enter amount, proceed to payment.
   - **Payment**: enter email, name, method (card / bank transfer). For card, use Flutterwave test card; if OTP is required, enter it on the next screen.

2. **Admin** – From home, click “Admin”. Log in with your backend user (same as Postman). Then:
   - **Dashboard**: select event, see **wallet balance**, **transactions** (filter by media / wishlist / gift / all), **withdraw** to event account or to another account (bank, account number, account name).

## CORS

Backend allows `http://localhost:3000` and `http://localhost:3001`. If you use another port, add it to `allowedOrigins` in the backend `index.js`.

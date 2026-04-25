import Link from "next/link";

import { UnlockForm } from "@/components/unlock-form";

export default function PurchaseSuccessPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6 py-16">
      <div className="w-full rounded-2xl border border-[#30363d] bg-[#11161d] p-8">
        <h1 className="text-2xl font-semibold text-[#e6edf3]">Payment received</h1>
        <p className="mt-3 text-sm leading-6 text-[#9da7b3]">
          Thanks for subscribing. If the webhook has already arrived, you can unlock immediately with your checkout
          email.
        </p>
        <div className="mt-6">
          <UnlockForm nextPath="/dashboard" />
        </div>
        <p className="mt-4 text-xs text-[#8b949e]">
          If verification fails, wait a minute for Stripe webhook delivery and try again.
        </p>
        <p className="mt-2 text-xs text-[#8b949e]">
          <Link href="/" className="text-[#79c0ff]">Return to homepage</Link>
        </p>
      </div>
    </main>
  );
}

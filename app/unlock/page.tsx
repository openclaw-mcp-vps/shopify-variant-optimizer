import Link from "next/link";

import { UnlockForm } from "@/components/unlock-form";

export default async function UnlockPage({
  searchParams
}: {
  searchParams?: Promise<{ next?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const nextPath = typeof params.next === "string" && params.next.startsWith("/") ? params.next : "/dashboard";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6 py-16">
      <div className="w-full rounded-2xl border border-[#30363d] bg-[#11161d] p-8">
        <h1 className="text-2xl font-semibold text-[#e6edf3]">Unlock your dashboard</h1>
        <p className="mt-3 text-sm leading-6 text-[#9da7b3]">
          Enter the email you used at checkout. We verify purchase status and set your secure access cookie.
        </p>
        <div className="mt-6">
          <UnlockForm nextPath={nextPath} />
        </div>
        <p className="mt-4 text-xs text-[#8b949e]">
          Need to purchase first? <Link href="/" className="text-[#79c0ff]">Go to pricing</Link>.
        </p>
      </div>
    </main>
  );
}

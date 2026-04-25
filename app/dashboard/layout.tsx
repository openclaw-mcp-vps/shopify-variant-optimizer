import Link from "next/link";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <header className="sticky top-0 z-20 border-b border-[#30363d] bg-[#0d1117]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <Link href="/dashboard" className="text-lg font-semibold">
              Shopify Variant Optimizer
            </Link>
            <p className="text-xs text-[#8b949e]">Inventory recommendations powered by live sales signals</p>
          </div>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/dashboard" className="rounded-md px-3 py-2 text-[#c9d1d9] hover:bg-[#161b22]">
              Overview
            </Link>
            <Link href="/dashboard/variants" className="rounded-md px-3 py-2 text-[#c9d1d9] hover:bg-[#161b22]">
              Variants
            </Link>
            <Link href="/dashboard/recommendations" className="rounded-md px-3 py-2 text-[#c9d1d9] hover:bg-[#161b22]">
              Recommendations
            </Link>
            <form action="/api/access/logout" method="post">
              <button
                type="submit"
                className="rounded-md border border-[#30363d] px-3 py-2 text-[#8b949e] hover:bg-[#161b22]"
              >
                Lock
              </button>
            </form>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-8">{children}</div>
    </div>
  );
}

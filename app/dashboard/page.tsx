import { formatDistanceToNow } from "date-fns";
import { ArrowRight, Boxes, ShoppingBag, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { PerformanceChart } from "@/components/performance-chart";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardSnapshot } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

export default async function DashboardPage({
  searchParams
}: {
  searchParams?: Promise<{ shop?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const snapshot = await getDashboardSnapshot(params.shop);
  const lastUpdated = snapshot.variants
    .map((item) => item.updatedAt)
    .sort((a, b) => (a < b ? 1 : -1))[0];

  return (
    <main className="space-y-8">
      <section className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total variants tracked</CardDescription>
            <CardTitle>{snapshot.summary.totalVariants}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>At-risk variants</CardDescription>
            <CardTitle className="text-[#ff7b72]">{snapshot.summary.atRiskVariants}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Dead stock units</CardDescription>
            <CardTitle className="text-[#e3b341]">{snapshot.summary.deadStockUnits}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Reorder candidates</CardDescription>
            <CardTitle className="text-[#3fb950]">{snapshot.summary.reorderCandidates}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Top 30-day variant revenue</CardTitle>
            <CardDescription>
              Shop: {snapshot.shopDomain} • Last update{" "}
              {lastUpdated ? formatDistanceToNow(new Date(lastUpdated), { addSuffix: true }) : "just now"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PerformanceChart data={snapshot.chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Connect your Shopify store</CardTitle>
            <CardDescription>Run OAuth install to receive live order webhook updates.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action="/api/shopify/auth" method="get" className="space-y-3">
              <label htmlFor="shop" className="text-sm text-[#8b949e]">
                Shopify domain (e.g. your-store.myshopify.com)
              </label>
              <input
                id="shop"
                name="shop"
                required
                className="h-10 w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 text-sm"
                placeholder="your-store.myshopify.com"
              />
              <button type="submit" className={cn(buttonVariants({ variant: "secondary" }), "w-full")}>
                Connect store
              </button>
            </form>
            <div className="mt-4 rounded-md border border-[#30363d] bg-[#0d1117] p-3 text-xs text-[#8b949e]">
              Live data pipelines ingest webhook events and queue variant metric updates through the background worker.
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Priority recommendations</h2>
          <Link href="/dashboard/recommendations" className="text-sm text-[#79c0ff] hover:underline">
            View all recommendations
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {snapshot.recommendations.slice(0, 3).map((recommendation) => (
            <Card key={recommendation.variantId}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-base">{recommendation.title}</CardTitle>
                  <Badge
                    variant={
                      recommendation.action === "discontinue"
                        ? "danger"
                        : recommendation.action === "reorder"
                          ? "warning"
                          : "success"
                    }
                  >
                    {recommendation.action}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[#9da7b3]">
                <p>{recommendation.reason}</p>
                <p className="text-[#c9d1d9]">{recommendation.impactEstimate}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#30363d] bg-[#11161d] p-4">
          <div className="flex items-center gap-2 text-[#79c0ff]">
            <ShoppingBag className="size-4" />
            Actionable ops
          </div>
          <p className="mt-2 text-sm text-[#9da7b3]">Recommendations are built for execution, not reporting decks.</p>
        </div>
        <div className="rounded-xl border border-[#30363d] bg-[#11161d] p-4">
          <div className="flex items-center gap-2 text-[#e3b341]">
            <TriangleAlert className="size-4" />
            Risk visibility
          </div>
          <p className="mt-2 text-sm text-[#9da7b3]">Detect dead stock and low-turnover variants before capital gets trapped.</p>
        </div>
        <div className="rounded-xl border border-[#30363d] bg-[#11161d] p-4">
          <div className="flex items-center gap-2 text-[#3fb950]">
            <Boxes className="size-4" />
            Reorder confidence
          </div>
          <p className="mt-2 text-sm text-[#9da7b3]">Use inventory coverage and sales velocity to reorder with better timing.</p>
        </div>
      </section>

      <Link href="/dashboard/variants" className={cn(buttonVariants({ variant: "primary" }), "w-fit gap-2")}>
        Review full variant table
        <ArrowRight className="size-4" />
      </Link>
    </main>
  );
}

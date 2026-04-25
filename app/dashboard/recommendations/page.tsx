import { RecommendationCard } from "@/components/recommendation-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardSnapshot } from "@/lib/dashboard-data";

export default async function DashboardRecommendationsPage({
  searchParams
}: {
  searchParams?: Promise<{ shop?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const snapshot = await getDashboardSnapshot(params.shop);

  const counts = {
    discontinue: snapshot.recommendations.filter((item) => item.action === "discontinue").length,
    reorder: snapshot.recommendations.filter((item) => item.action === "reorder").length,
    promote: snapshot.recommendations.filter((item) => item.action === "promote").length
  };

  return (
    <main className="space-y-6">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl">Action queue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Badge variant="danger">Discontinue: {counts.discontinue}</Badge>
            <Badge variant="warning">Reorder: {counts.reorder}</Badge>
            <Badge variant="success">Promote: {counts.promote}</Badge>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {snapshot.recommendations.length > 0 ? (
          snapshot.recommendations.map((recommendation) => (
            <RecommendationCard key={recommendation.variantId} recommendation={recommendation} />
          ))
        ) : (
          <Card>
            <CardContent className="pt-6 text-sm text-[#8b949e]">No actionable recommendations right now.</CardContent>
          </Card>
        )}
      </section>
    </main>
  );
}

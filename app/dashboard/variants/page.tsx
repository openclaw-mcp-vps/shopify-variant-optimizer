import { VariantTable } from "@/components/variant-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardSnapshot } from "@/lib/dashboard-data";

export default async function DashboardVariantsPage({
  searchParams
}: {
  searchParams?: Promise<{ shop?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const snapshot = await getDashboardSnapshot(params.shop);

  return (
    <main className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Variant performance table</CardTitle>
          <CardDescription>
            Filter by action and scan variant-level units sold, inventory risk, margin profile, and recommendation score.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <VariantTable rows={snapshot.rows} />
        </CardContent>
      </Card>
    </main>
  );
}

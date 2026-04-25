"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { RecommendationAction, VariantMetric } from "@/lib/variant-analyzer";

type VariantRow = VariantMetric & {
  recommendationAction: RecommendationAction;
  recommendationReason: string;
  score: number;
};

function actionBadgeVariant(action: RecommendationAction): "danger" | "warning" | "success" | "default" {
  if (action === "discontinue") {
    return "danger";
  }

  if (action === "reorder") {
    return "warning";
  }

  if (action === "promote") {
    return "success";
  }

  return "default";
}

export function VariantTable({ rows }: { rows: VariantRow[] }) {
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<RecommendationAction | "all">("all");

  const filteredRows = useMemo(() => {
    return rows
      .filter((row) => {
        if (actionFilter === "all") {
          return true;
        }

        return row.recommendationAction === actionFilter;
      })
      .filter((row) => {
        const text = `${row.title} ${row.sku}`.toLowerCase();
        return text.includes(query.toLowerCase());
      })
      .sort((a, b) => b.score - a.score);
  }, [rows, query, actionFilter]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Input
          placeholder="Search by variant title or SKU"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          className="h-10 rounded-md border border-[#30363d] bg-[#0d1117] px-3 text-sm text-[#c9d1d9] focus:outline-none focus:ring-2 focus:ring-[#58a6ff]"
          value={actionFilter}
          onChange={(event) => setActionFilter(event.target.value as RecommendationAction | "all")}
        >
          <option value="all">All actions</option>
          <option value="promote">Promote</option>
          <option value="reorder">Reorder</option>
          <option value="discontinue">Discontinue</option>
          <option value="hold">Hold</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#30363d]">
        <table className="min-w-full divide-y divide-[#21262d] text-sm">
          <thead className="bg-[#11161d] text-left text-xs uppercase tracking-wide text-[#8b949e]">
            <tr>
              <th className="px-4 py-3">Variant</th>
              <th className="px-4 py-3">30d Units</th>
              <th className="px-4 py-3">Inventory</th>
              <th className="px-4 py-3">30d Revenue</th>
              <th className="px-4 py-3">Margin</th>
              <th className="px-4 py-3">Recommendation</th>
              <th className="px-4 py-3">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#21262d] bg-[#0d1117] text-[#c9d1d9]">
            {filteredRows.map((row) => (
              <tr key={row.variantId}>
                <td className="px-4 py-3">
                  <div className="font-medium text-[#e6edf3]">{row.title}</div>
                  <div className="text-xs text-[#8b949e]">{row.sku}</div>
                </td>
                <td className="px-4 py-3">{row.sold30d}</td>
                <td className="px-4 py-3">{row.inventory}</td>
                <td className="px-4 py-3">${row.revenue30d.toLocaleString()}</td>
                <td className="px-4 py-3">{row.marginPct}%</td>
                <td className="px-4 py-3">
                  <Badge variant={actionBadgeVariant(row.recommendationAction)}>{row.recommendationAction}</Badge>
                </td>
                <td className="px-4 py-3">{row.score}</td>
              </tr>
            ))}
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#8b949e]">
                  No variants match your current filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

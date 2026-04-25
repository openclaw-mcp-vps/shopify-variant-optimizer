import { ArrowDownRight, ArrowUpRight, Boxes, Megaphone } from "lucide-react";

import type { VariantRecommendation } from "@/lib/variant-analyzer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function actionUI(action: VariantRecommendation["action"]) {
  if (action === "discontinue") {
    return {
      label: "Discontinue",
      icon: ArrowDownRight,
      tone: "danger" as const
    };
  }

  if (action === "reorder") {
    return {
      label: "Reorder",
      icon: Boxes,
      tone: "warning" as const
    };
  }

  return {
    label: "Promote",
    icon: Megaphone,
    tone: "success" as const
  };
}

export function RecommendationCard({ recommendation }: { recommendation: VariantRecommendation }) {
  const ui = actionUI(recommendation.action);
  const Icon = ui.icon;

  return (
    <Card className="h-full">
      <CardHeader className="space-y-3 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base text-[#e6edf3]">{recommendation.title}</CardTitle>
            <p className="mt-1 text-xs text-[#8b949e]">SKU {recommendation.sku}</p>
          </div>
          <Badge variant={ui.tone} className="gap-1.5">
            <Icon className="size-3.5" />
            {ui.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6 text-[#c9d1d9]">{recommendation.reason}</p>
        <div className="rounded-lg border border-[#30363d] bg-[#0d1117] p-3 text-sm text-[#8b949e]">
          {recommendation.impactEstimate}
        </div>
        <div className="flex items-center justify-between text-xs text-[#8b949e]">
          <span>Priority score: {recommendation.score}</span>
          <span className="flex items-center gap-1 text-[#79c0ff]">
            <ArrowUpRight className="size-3.5" />
            {Math.round(recommendation.confidence * 100)}% confidence
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

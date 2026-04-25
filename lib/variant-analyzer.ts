export type RecommendationAction = "discontinue" | "promote" | "reorder" | "hold";

export type VariantMetric = {
  shopDomain: string;
  variantId: string;
  sku: string;
  title: string;
  inventory: number;
  sold30d: number;
  revenue30d: number;
  marginPct: number;
  returns30d: number;
  daysSinceLastSale: number;
  updatedAt: string;
};

export type VariantRecommendation = {
  variantId: string;
  sku: string;
  title: string;
  action: RecommendationAction;
  score: number;
  confidence: number;
  reason: string;
  impactEstimate: string;
};

export type AnalysisSummary = {
  totalVariants: number;
  atRiskVariants: number;
  deadStockUnits: number;
  reorderCandidates: number;
  topOpportunityValue: number;
};

export type AnalysisResult = {
  generatedAt: string;
  recommendations: VariantRecommendation[];
  summary: AnalysisSummary;
};

function round(value: number, precision = 2): number {
  const p = 10 ** precision;
  return Math.round(value * p) / p;
}

export function analyzeVariant(metric: VariantMetric): VariantRecommendation {
  const dailyVelocity = metric.sold30d / 30;
  const inventoryCoverageDays = metric.inventory / Math.max(dailyVelocity, 0.1);
  const returnRate = metric.returns30d / Math.max(metric.sold30d, 1);

  if (metric.sold30d <= 2 && metric.inventory >= 10 && metric.daysSinceLastSale >= 45) {
    const score = Math.min(98, 70 + metric.inventory / 2 + metric.daysSinceLastSale / 6);
    return {
      variantId: metric.variantId,
      sku: metric.sku,
      title: metric.title,
      action: "discontinue",
      score: round(score, 1),
      confidence: 0.9,
      reason: `Very low velocity (${metric.sold30d} units/30d), high idle inventory (${metric.inventory}), and no sale for ${metric.daysSinceLastSale} days.`,
      impactEstimate: `Liquidating this variant can free ~${metric.inventory} units of dead stock and reduce carrying cost.`
    };
  }

  if (metric.sold30d >= 15 && inventoryCoverageDays < 14) {
    const score = Math.min(97, 72 + metric.sold30d * 0.7 + (14 - inventoryCoverageDays));
    return {
      variantId: metric.variantId,
      sku: metric.sku,
      title: metric.title,
      action: "reorder",
      score: round(score, 1),
      confidence: 0.86,
      reason: `Strong velocity (${metric.sold30d} units/30d) with only ${round(inventoryCoverageDays, 1)} days of stock coverage.`,
      impactEstimate: `Reorder now to avoid stockout and protect roughly $${Math.round(metric.revenue30d)} in next-month revenue.`
    };
  }

  if (metric.sold30d >= 6 && metric.marginPct >= 35 && returnRate <= 0.08) {
    const score = Math.min(95, 64 + metric.marginPct / 2 + metric.sold30d * 0.6);
    return {
      variantId: metric.variantId,
      sku: metric.sku,
      title: metric.title,
      action: "promote",
      score: round(score, 1),
      confidence: 0.81,
      reason: `Healthy demand, ${metric.marginPct}% margin, and low return rate (${round(returnRate * 100, 1)}%).`,
      impactEstimate: `A paid/social promotion could scale this winner while maintaining margin efficiency.`
    };
  }

  const baselineScore = Math.max(30, 50 - returnRate * 100 + metric.marginPct / 4);
  return {
    variantId: metric.variantId,
    sku: metric.sku,
    title: metric.title,
    action: "hold",
    score: round(baselineScore, 1),
    confidence: 0.62,
    reason: "Current performance is stable with no immediate inventory action required.",
    impactEstimate: "Monitor weekly and revisit if demand velocity or return rate changes materially."
  };
}

export function analyzeVariants(metrics: VariantMetric[]): AnalysisResult {
  const recommendations = metrics.map((metric) => analyzeVariant(metric));
  const actionable = recommendations.filter((rec) => rec.action !== "hold");

  const atRiskMetrics = metrics.filter((metric) => {
    const rec = recommendations.find((item) => item.variantId === metric.variantId);
    return rec?.action === "discontinue";
  });

  const reorderCandidates = recommendations.filter((rec) => rec.action === "reorder").length;
  const topOpportunityValue = recommendations
    .filter((rec) => rec.action === "promote" || rec.action === "reorder")
    .slice(0, 5)
    .reduce((sum, rec) => {
      const metric = metrics.find((item) => item.variantId === rec.variantId);
      return sum + (metric?.revenue30d ?? 0);
    }, 0);

  return {
    generatedAt: new Date().toISOString(),
    recommendations: actionable.sort((a, b) => b.score - a.score),
    summary: {
      totalVariants: metrics.length,
      atRiskVariants: atRiskMetrics.length,
      deadStockUnits: atRiskMetrics.reduce((sum, item) => sum + item.inventory, 0),
      reorderCandidates,
      topOpportunityValue: round(topOpportunityValue, 0)
    }
  };
}

export function getDemoVariantMetrics(): VariantMetric[] {
  const now = new Date().toISOString();

  return [
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1001",
      sku: "HOOD-BLK-S",
      title: "Essential Hoodie / Black / Small",
      inventory: 8,
      sold30d: 28,
      revenue30d: 1456,
      marginPct: 42,
      returns30d: 1,
      daysSinceLastSale: 1,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1002",
      sku: "HOOD-BLK-XL",
      title: "Essential Hoodie / Black / XL",
      inventory: 46,
      sold30d: 1,
      revenue30d: 52,
      marginPct: 39,
      returns30d: 0,
      daysSinceLastSale: 73,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1003",
      sku: "TSH-WHT-M",
      title: "Core Tee / White / Medium",
      inventory: 18,
      sold30d: 16,
      revenue30d: 528,
      marginPct: 51,
      returns30d: 0,
      daysSinceLastSale: 2,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1004",
      sku: "TSH-WHT-XS",
      title: "Core Tee / White / XS",
      inventory: 31,
      sold30d: 2,
      revenue30d: 66,
      marginPct: 47,
      returns30d: 1,
      daysSinceLastSale: 59,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1005",
      sku: "CAP-NAVY-ONE",
      title: "Dad Cap / Navy / One Size",
      inventory: 12,
      sold30d: 21,
      revenue30d: 672,
      marginPct: 55,
      returns30d: 0,
      daysSinceLastSale: 1,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1006",
      sku: "BAG-GRN-ONE",
      title: "Tote Bag / Forest / One Size",
      inventory: 64,
      sold30d: 0,
      revenue30d: 0,
      marginPct: 44,
      returns30d: 0,
      daysSinceLastSale: 90,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1007",
      sku: "MUG-WHT-12OZ",
      title: "Ceramic Mug / White / 12oz",
      inventory: 14,
      sold30d: 11,
      revenue30d: 264,
      marginPct: 48,
      returns30d: 0,
      daysSinceLastSale: 3,
      updatedAt: now
    },
    {
      shopDomain: "demo-shop.myshopify.com",
      variantId: "v_1008",
      sku: "MUG-BLK-12OZ",
      title: "Ceramic Mug / Black / 12oz",
      inventory: 4,
      sold30d: 17,
      revenue30d: 408,
      marginPct: 46,
      returns30d: 1,
      daysSinceLastSale: 1,
      updatedAt: now
    }
  ];
}

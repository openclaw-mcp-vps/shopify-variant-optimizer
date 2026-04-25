import { listVariantMetrics } from "@/lib/database";
import {
  analyzeVariant,
  analyzeVariants,
  getDemoVariantMetrics,
  type VariantMetric,
  type VariantRecommendation
} from "@/lib/variant-analyzer";

export type DashboardSnapshot = {
  shopDomain: string;
  variants: VariantMetric[];
  recommendations: VariantRecommendation[];
  rows: Array<
    VariantMetric & {
      recommendationAction: VariantRecommendation["action"];
      recommendationReason: string;
      score: number;
    }
  >;
  chartData: Array<{ name: string; revenue: number }>;
  summary: {
    totalVariants: number;
    atRiskVariants: number;
    deadStockUnits: number;
    reorderCandidates: number;
    topOpportunityValue: number;
  };
};

export async function getDashboardSnapshot(shopDomain?: string): Promise<DashboardSnapshot> {
  const domain = shopDomain || "demo-shop.myshopify.com";
  const storedVariants = await listVariantMetrics(domain);
  const variants = storedVariants.length > 0 ? storedVariants : getDemoVariantMetrics();

  const analysis = analyzeVariants(variants);

  const rows = variants.map((variant) => {
    const recommendation =
      analysis.recommendations.find((item) => item.variantId === variant.variantId) ?? analyzeVariant(variant);

    return {
      ...variant,
      recommendationAction: recommendation.action,
      recommendationReason: recommendation.reason,
      score: recommendation.score
    };
  });

  const chartData = variants
    .slice()
    .sort((a, b) => b.revenue30d - a.revenue30d)
    .slice(0, 8)
    .map((variant) => ({
      name: variant.title.length > 22 ? `${variant.title.slice(0, 22)}...` : variant.title,
      revenue: Math.round(variant.revenue30d)
    }));

  return {
    shopDomain: domain,
    variants,
    recommendations: analysis.recommendations,
    rows,
    chartData,
    summary: analysis.summary
  };
}

import Link from "next/link";
import { ArrowRight, BadgeCheck, Boxes, Bot, Sparkles, TrendingDown, TrendingUp } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const faqs = [
  {
    question: "How quickly can I see useful recommendations?",
    answer:
      "Most stores get first recommendations within minutes of connecting Shopify. The analyzer updates as new order webhooks arrive and keeps a rolling 30-day performance view."
  },
  {
    question: "What happens if I have seasonal products?",
    answer:
      "The engine weighs recency and velocity together, so seasonal variants avoid immediate discontinuation when there are clear historical sales spikes and healthy margins."
  },
  {
    question: "Can I use this before replacing my existing inventory workflow?",
    answer:
      "Yes. The recommendations are designed as operational guidance. You can validate suggestions against your existing workflow before making changes in Shopify."
  },
  {
    question: "Who is this built for?",
    answer:
      "Shopify operators and founders with 50+ SKUs who need to reduce dead stock, protect cash flow, and scale winning variants faster."
  }
];

const problemPoints = [
  {
    icon: TrendingDown,
    title: "Dead stock compounds quietly",
    body: "Low-performing size and color variants absorb working capital and warehouse space long after customer demand has moved on."
  },
  {
    icon: TrendingUp,
    title: "Winners stock out too fast",
    body: "Fast-moving variants often run out because reorder decisions rely on intuition instead of signal-driven inventory coverage metrics."
  },
  {
    icon: Boxes,
    title: "Variant sprawl creates noise",
    body: "As catalogs grow, every SKU decision gets slower. Teams lose confidence in which variants deserve promotion, reorder, or retirement."
  }
];

const solutionPoints = [
  {
    icon: Bot,
    title: "Automated action classification",
    body: "Each variant is scored and tagged as discontinue, promote, reorder, or hold based on velocity, margin, return rate, and inventory coverage."
  },
  {
    icon: Sparkles,
    title: "Recommendation cards with impact",
    body: "Every action comes with a reason and projected operational impact, so teams can execute quickly without digging through reports."
  },
  {
    icon: BadgeCheck,
    title: "Webhook-powered freshness",
    body: "Shopify order webhooks feed the analyzer continuously, keeping recommendations aligned with what is happening in the store now."
  }
];

export default function LandingPage() {
  const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK as string;

  return (
    <main className="bg-[#0d1117] text-[#e6edf3]">
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-12 md:pt-20">
        <div className="rounded-3xl border border-[#30363d] bg-[radial-gradient(circle_at_top_right,_rgba(31,111,235,0.28),_rgba(13,17,23,1)_42%)] p-8 md:p-12">
          <div className="inline-flex items-center rounded-full border border-[#2f81f7]/40 bg-[#1f6feb]/15 px-4 py-1 text-sm text-[#79c0ff]">
            e-commerce-ops • $15/month
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
            Auto-optimize product variants based on sales data
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#9da7b3]">
            Shopify Variant Optimizer analyzes variant performance and tells you exactly what to discontinue,
            promote, or reorder. Stop carrying dead stock and stop missing revenue from preventable stockouts.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={paymentLink}
              className={cn(buttonVariants({ variant: "primary", size: "lg" }), "gap-2")}
            >
              Start for $15/month
              <ArrowRight className="size-4" />
            </a>
            <Link href="/unlock" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
              Already purchased? Unlock access
            </Link>
          </div>
          <p className="mt-3 text-sm text-[#8b949e]">Hosted Stripe checkout. No sales-team call required.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="text-2xl font-semibold md:text-3xl">Why Shopify stores lose margin on variants</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {problemPoints.map((item) => (
            <article key={item.title} className="rounded-2xl border border-[#30363d] bg-[#11161d] p-6">
              <item.icon className="size-6 text-[#ff7b72]" />
              <h3 className="mt-4 text-xl font-medium">{item.title}</h3>
              <p className="mt-3 leading-7 text-[#9da7b3]">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="text-2xl font-semibold md:text-3xl">How Shopify Variant Optimizer solves it</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {solutionPoints.map((item) => (
            <article key={item.title} className="rounded-2xl border border-[#30363d] bg-[#11161d] p-6">
              <item.icon className="size-6 text-[#79c0ff]" />
              <h3 className="mt-4 text-xl font-medium">{item.title}</h3>
              <p className="mt-3 leading-7 text-[#9da7b3]">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-8 rounded-3xl border border-[#30363d] bg-[#11161d] p-8 md:grid-cols-[1.3fr_1fr] md:p-10">
          <div>
            <h2 className="text-2xl font-semibold md:text-3xl">Pricing that scales with operators, not enterprises</h2>
            <p className="mt-4 max-w-xl text-[#9da7b3] leading-7">
              One plan. Full feature set. Built for teams that need fast operational signal, not another analytics
              dashboard they never action.
            </p>
            <ul className="mt-6 space-y-3 text-[#c9d1d9]">
              <li>• Variant-level discontinue, promote, and reorder recommendations</li>
              <li>• Shopify webhook ingestion with rolling 30-day metrics</li>
              <li>• Inventory-risk snapshots and revenue opportunity scoring</li>
              <li>• Paywalled dashboard access for purchased accounts</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-[#30363d] bg-[#0d1117] p-6">
            <p className="text-sm uppercase tracking-wide text-[#8b949e]">Growth plan</p>
            <p className="mt-3 text-4xl font-semibold">
              $15<span className="text-base font-normal text-[#8b949e]">/month</span>
            </p>
            <p className="mt-4 text-sm text-[#9da7b3]">Ideal for stores with 50+ SKUs and active weekly inventory decisions.</p>
            <a
              href={paymentLink}
              className={cn(buttonVariants({ variant: "primary", size: "lg" }), "mt-6 w-full")}
            >
              Buy now
            </a>
            <Link href="/unlock" className={cn(buttonVariants({ variant: "ghost" }), "mt-3 w-full")}>I already paid</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <h2 className="text-2xl font-semibold md:text-3xl">FAQ</h2>
        <div className="mt-8 grid gap-4">
          {faqs.map((faq) => (
            <article key={faq.question} className="rounded-xl border border-[#30363d] bg-[#11161d] p-6">
              <h3 className="text-lg font-medium">{faq.question}</h3>
              <p className="mt-3 leading-7 text-[#9da7b3]">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

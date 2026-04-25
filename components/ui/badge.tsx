import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-[#30363d] bg-[#161b22] text-[#c9d1d9]",
        success: "border-[#2ea043]/40 bg-[#238636]/20 text-[#3fb950]",
        warning: "border-[#d29922]/40 bg-[#bb8009]/20 text-[#e3b341]",
        danger: "border-[#f85149]/40 bg-[#da3633]/20 text-[#ff7b72]",
        info: "border-[#58a6ff]/40 bg-[#1f6feb]/20 text-[#79c0ff]"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

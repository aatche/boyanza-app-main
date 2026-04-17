"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const chipVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors select-none",
  {
    variants: {
      variant: {
        default:
          "border-border bg-card text-foreground hover:border-primary/40 hover:bg-primary/5",
        active:
          "border-primary bg-primary text-primary-foreground",
        muted:
          "border-transparent bg-muted text-muted-foreground hover:bg-muted/80",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof chipVariants> {
  children: React.ReactNode;
}

export function Chip({ className, variant, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={cn(chipVariants({ variant, className }))}
      {...props}
    >
      {children}
    </button>
  );
}

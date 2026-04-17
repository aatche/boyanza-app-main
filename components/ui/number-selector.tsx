"use client";

import { cn } from "@/lib/utils";

interface NumberSelectorProps {
  options: number[];
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

export function NumberSelector({
  options,
  value,
  onChange,
  disabled,
  className,
}: NumberSelectorProps) {
  return (
    <div className={cn("flex items-center justify-center gap-3", className)}>
      {options.map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl text-base font-bold transition-colors",
            value === n
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-secondary text-muted-foreground hover:bg-accent"
          )}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

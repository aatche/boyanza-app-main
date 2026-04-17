import { cn } from "@/lib/utils";

interface ActionBarProps {
  className?: string;
  children: React.ReactNode;
}

export function ActionBar({ className, children }: ActionBarProps) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-sm px-4 py-3 safe-area-pb",
        className
      )}
    >
      <div className="mx-auto flex max-w-lg items-center justify-center gap-3">
        {children}
      </div>
    </div>
  );
}

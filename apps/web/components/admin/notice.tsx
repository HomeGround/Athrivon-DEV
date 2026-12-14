import { AlertTriangle, CircleAlert, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const variants = {
  error: { icon: CircleAlert, className: "border-destructive/40 bg-destructive/10 text-destructive" },
  warning: { icon: AlertTriangle, className: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  info: { icon: Info, className: "border-border bg-muted/40 text-muted-foreground" },
} as const;

/** Inline banner for errors, warnings and hints. */
export function Notice({
  variant = "info",
  children,
  className,
}: {
  variant?: keyof typeof variants;
  children: React.ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: variantClassName } = variants[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2 rounded-lg border px-3 py-2 text-sm", variantClassName, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

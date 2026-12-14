import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Label + input pair used across the admin forms. */
export function FormField({
  label,
  id,
  hint,
  ...inputProps
}: Omit<React.ComponentProps<"input">, "className"> & { label: string; id: string; hint?: string }) {
  return (
    <div className="space-y-2 text-left">
      <Label htmlFor={id} required={inputProps.required}>
        {label}
      </Label>
      <Input id={id} className="h-11" {...inputProps} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

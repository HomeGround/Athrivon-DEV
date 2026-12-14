import { FormField } from "@/components/admin/form-field";

/** 6-digit authenticator-app code input. */
export function CodeField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <FormField
      id="totp-code"
      label="6-digit code"
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="123456"
      maxLength={6}
      pattern="[0-9]{6}"
      required
      autoFocus
    />
  );
}

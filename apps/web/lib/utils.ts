import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

/** Validates a well-formed email address (defense-in-depth alongside the input's native `type="email"` check). */
export function validateEmail(raw: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? null : "Enter a valid email address"
}

/** Strips formatting and validates an Indian 10-digit mobile number, however the visitor typed it ("+91 98765 43210", "09876543210", "9876543210", …). */
export function validateMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, "")
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2)
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1)

  return /^[6-9]\d{9}$/.test(digits) ? null : "Enter a valid 10-digit mobile number"
}

/** Enforces the signup password policy: 8+ characters with at least one uppercase letter, one number, and one special character. */
export function validatePassword(raw: string): string | null {
  if (raw.length < 8) return "Password must be at least 8 characters"
  if (!/[A-Z]/.test(raw)) return "Password must include at least one uppercase letter"
  if (!/[0-9]/.test(raw)) return "Password must include at least one number"
  if (!/[^A-Za-z0-9]/.test(raw)) return "Password must include at least one special character"

  return null
}

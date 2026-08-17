/** Normalizes optional free-text input: trims, and maps empty/absent values to null. */
export function optionalString(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

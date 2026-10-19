"use client";

import { ImageIcon, Trash2 } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Only JPEG, PNG, or WEBP images are allowed";
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return "Image must be 10MB or smaller";
  }
  return null;
}

/** A labeled file picker with live preview and an optional remove action — shared by every profile's avatar/cover-image edit dialog. */
export function ImageUploadField({
  id,
  label,
  currentUrl,
  previewClassName,
  onFileSelected,
  onRemove,
  removing,
}: {
  id: string;
  label: string;
  currentUrl: string | null;
  previewClassName: string;
  onFileSelected: (file: File | null) => void;
  onRemove?: () => void;
  removing?: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Revoke the object URL when it's replaced or the dialog unmounts, so we
  // don't leak blob references for images the user picked but never saved.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setPreview(null);
      setError(null);
      onFileSelected(null);
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      onFileSelected(null);
      event.target.value = "";
      return;
    }

    setError(null);
    setPreview(URL.createObjectURL(file));
    onFileSelected(file);
  }

  const displayUrl = preview ?? currentUrl;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {currentUrl && onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 gap-1 px-2 text-xs text-destructive hover:text-destructive"
            disabled={removing}
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" />
            {removing ? "Removing…" : "Remove"}
          </Button>
        )}
      </div>

      {displayUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={displayUrl} alt="" className={previewClassName} />
      ) : (
        <div className={cn(previewClassName, "flex items-center justify-center bg-muted text-muted-foreground")}>
          <ImageIcon className="size-6" />
        </div>
      )}

      <Input id={id} type="file" accept={IMAGE_ACCEPT} onChange={handleChange} />
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

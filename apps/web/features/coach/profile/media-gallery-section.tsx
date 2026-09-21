"use client";

import { FileVideo, PlayCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import { deleteMediaItem, updateMediaCaption, uploadMediaItem } from "@/lib/api/coach-profile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionCard } from "@/features/dashboard/section-card";
import type { CoachMediaType, CoachProfile } from "@/lib/api/types";

type MediaItem = CoachProfile["mediaItems"][number];

export function MediaGallerySection({ mediaItems }: { mediaItems: MediaItem[] }) {
  const [open, setOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const { deletingId, remove } = useDeleteAction("Remove this media item?");

  return (
    <SectionCard
      title="Media gallery"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button variant="secondary" size="icon-sm" className="shadow-md" aria-label="Add media" />
            }
          >
            <Plus />
          </DialogTrigger>
          <AddMediaDialogContent onOpenChange={setOpen} />
        </Dialog>
      }
    >
      {mediaItems.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add photos or videos from training sessions, facilities, or events.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {mediaItems.map((item) => (
            <div
              key={item.id}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-muted"
            >
              {item.type === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt={item.caption ?? ""} className="size-full object-cover" />
              ) : (
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="relative block size-full">
                  {/* Media Fragments hash (#t=) makes the browser seek there and
                      paint that frame without playing — a thumbnail with no
                      server-side frame extraction or extra storage. */}
                  <video
                    src={`${item.url}#t=0.5`}
                    className="size-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors hover:bg-black/35">
                    <PlayCircle className="size-10 text-white drop-shadow-md" />
                  </div>
                </a>
              )}

              {item.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                  <p className="line-clamp-2 text-xs text-white">{item.caption}</p>
                </div>
              )}

              <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                <Button
                  variant="secondary"
                  size="icon-sm"
                  className="shadow-md"
                  aria-label="Edit caption"
                  onClick={() => setEditingItem(item)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="secondary"
                  size="icon-sm"
                  className="shadow-md"
                  aria-label="Delete media item"
                  disabled={deletingId === item.id}
                  onClick={() => remove(item.id, () => deleteMediaItem(item.id))}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={editingItem !== null} onOpenChange={(next) => !next && setEditingItem(null)}>
        {editingItem && (
          <EditCaptionDialogContent item={editingItem} onOpenChange={() => setEditingItem(null)} />
        )}
      </Dialog>
    </SectionCard>
  );
}

const MEDIA_ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime";
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_MIME_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const CAPTION_MAX_LENGTH = 100;

function validateMediaFile(file: File): string | null {
  if (IMAGE_MIME_TYPES.includes(file.type)) {
    return file.size > IMAGE_MAX_BYTES ? "Images must be 10MB or smaller" : null;
  }
  if (VIDEO_MIME_TYPES.includes(file.type)) {
    return file.size > VIDEO_MAX_BYTES ? "Videos must be 100MB or smaller" : null;
  }
  return "Only JPEG/PNG/WEBP images or MP4/WEBM/MOV videos are allowed";
}

function EditCaptionDialogContent({
  item,
  onOpenChange,
}: {
  item: MediaItem;
  onOpenChange: (open: boolean) => void;
}) {
  const [caption, setCaption] = useState(item.caption ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => updateMediaCaption(item.id, caption || null));
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Edit caption</DialogTitle>
      </DialogHeader>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="edit-media-caption">Caption</Label>
            <span className="text-xs text-muted-foreground">
              {caption.length}/{CAPTION_MAX_LENGTH}
            </span>
          </div>
          <Input
            id="edit-media-caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value.slice(0, CAPTION_MAX_LENGTH))}
            maxLength={CAPTION_MAX_LENGTH}
            placeholder="Add a caption (optional)"
          />
        </div>

        {error && <p className="text-xs font-medium text-destructive">{error}</p>}

        <DialogFooter>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function AddMediaDialogContent({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<CoachMediaType | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const { saving, error, save } = useSaveAction(() => {
    onOpenChange(false);
    setFile(null);
    setType(null);
    setCaption("");
  });

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;

    if (!picked) {
      setFile(null);
      setType(null);
      setPreview(null);
      setFileError(null);
      return;
    }

    const validationError = validateMediaFile(picked);
    if (validationError) {
      setFileError(validationError);
      setFile(null);
      setType(null);
      event.target.value = "";
      return;
    }

    setFileError(null);
    setFile(picked);
    setType(IMAGE_MIME_TYPES.includes(picked.type) ? "IMAGE" : "VIDEO");
    setPreview(IMAGE_MIME_TYPES.includes(picked.type) ? URL.createObjectURL(picked) : null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !type) return;
    void save(() => uploadMediaItem(file, type, caption || null));
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add media</DialogTitle>
      </DialogHeader>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="media-file">Photo or video</Label>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="aspect-square w-32 rounded-lg object-cover" />
          )}
          {file && type === "VIDEO" && (
            <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
              <FileVideo className="size-4 shrink-0" />
              <span className="truncate">{file.name}</span>
            </div>
          )}
          <Input id="media-file" type="file" accept={MEDIA_ACCEPT} onChange={handleFileChange} required />
          {fileError && <p className="text-xs font-medium text-destructive">{fileError}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="media-caption">Caption (optional)</Label>
            <span className="text-xs text-muted-foreground">
              {caption.length}/{CAPTION_MAX_LENGTH}
            </span>
          </div>
          <Input
            id="media-caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value.slice(0, CAPTION_MAX_LENGTH))}
            maxLength={CAPTION_MAX_LENGTH}
          />
        </div>

        {error && <p className="text-xs font-medium text-destructive">{error}</p>}

        <DialogFooter>
          <Button type="submit" disabled={saving || !file}>
            {saving ? "Adding…" : "Add"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

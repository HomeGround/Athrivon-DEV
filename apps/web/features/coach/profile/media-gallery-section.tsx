"use client";

import { PlayCircle, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import { addMediaItem, deleteMediaItem, type MediaItemInput } from "@/lib/api/coach-profile";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "./section-card";
import type { CoachProfile } from "@/lib/api/types";

type MediaItem = CoachProfile["mediaItems"][number];

export function MediaGallerySection({ mediaItems }: { mediaItems: MediaItem[] }) {
  const [open, setOpen] = useState(false);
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
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
                >
                  <PlayCircle className="size-8" />
                  <span className="px-2 text-center text-xs">Watch video</span>
                </a>
              )}

              {item.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                  <p className="line-clamp-2 text-xs text-white">{item.caption}</p>
                </div>
              )}

              <Button
                variant="secondary"
                size="icon-sm"
                className="absolute top-2 right-2 opacity-0 shadow-md transition-opacity group-hover:opacity-100"
                aria-label="Delete media item"
                disabled={deletingId === item.id}
                onClick={() => remove(item.id, () => deleteMediaItem(item.id))}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function AddMediaDialogContent({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [url, setUrl] = useState("");
  const [type, setType] = useState<MediaItemInput["type"]>("IMAGE");
  const [caption, setCaption] = useState("");
  const { saving, error, save } = useSaveAction(() => {
    onOpenChange(false);
    setUrl("");
    setCaption("");
    setType("IMAGE");
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => addMediaItem({ url, type, caption: caption || null }));
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add media</DialogTitle>
      </DialogHeader>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={type} onValueChange={(value) => setType(value as MediaItemInput["type"])}>
            <SelectTrigger className="h-11 w-full justify-between">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="IMAGE">Photo</SelectItem>
              <SelectItem value="VIDEO">Video</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="media-url">URL</Label>
          <Input
            id="media-url"
            placeholder="https://…"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="media-caption">Caption (optional)</Label>
          <Input
            id="media-caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
          />
        </div>

        {error && <p className="text-xs font-medium text-destructive">{error}</p>}

        <DialogFooter>
          <Button type="submit" disabled={saving}>
            {saving ? "Adding…" : "Add"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

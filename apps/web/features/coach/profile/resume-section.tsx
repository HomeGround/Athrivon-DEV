"use client";

import { FileText, Trash2, Upload } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import { deleteResume, uploadResume } from "@/lib/api/coach-profile";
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

const RESUME_ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const RESUME_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const RESUME_MAX_BYTES = 5 * 1024 * 1024;

function validateResumeFile(file: File): string | null {
  if (!RESUME_MIME_TYPES.includes(file.type)) {
    return "Only PDF, DOC, or DOCX files are allowed";
  }
  if (file.size > RESUME_MAX_BYTES) {
    return "Resume must be 5MB or smaller";
  }
  return null;
}

export function ResumeSection({
  resumeUrl,
  resumeFileName,
}: {
  resumeUrl: string | null;
  resumeFileName: string | null;
}) {
  const [open, setOpen] = useState(false);
  const { deletingId, remove } = useDeleteAction("Remove your resume?");

  return (
    <SectionCard
      title="Resume"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button
                variant="secondary"
                size="icon-sm"
                className="shadow-md"
                aria-label={resumeUrl ? "Replace resume" : "Upload resume"}
              />
            }
          >
            <Upload />
          </DialogTrigger>
          <UploadResumeDialogContent onOpenChange={setOpen} />
        </Dialog>
      }
    >
      {resumeUrl ? (
        <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card">
            <FileText className="size-4 text-muted-foreground" />
          </div>
          <a
            href={resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 truncate text-sm font-medium text-foreground hover:underline"
          >
            {resumeFileName ?? "Resume"}
          </a>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
            aria-label="Delete resume"
            disabled={deletingId === "resume"}
            onClick={() => remove("resume", deleteResume)}
          >
            <Trash2 />
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Upload your resume so venues and athletes can review your full coaching background.
        </p>
      )}
    </SectionCard>
  );
}

function UploadResumeDialogContent({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const { saving, error, save } = useSaveAction(() => {
    onOpenChange(false);
    setFile(null);
  });

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;

    if (!picked) {
      setFile(null);
      setFileError(null);
      return;
    }

    const validationError = validateResumeFile(picked);
    if (validationError) {
      setFileError(validationError);
      setFile(null);
      event.target.value = "";
      return;
    }

    setFileError(null);
    setFile(picked);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    void save(() => uploadResume(file));
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Upload resume</DialogTitle>
      </DialogHeader>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="resume-file">PDF, DOC, or DOCX — max 5MB</Label>
          {file && (
            <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
              <FileText className="size-4 shrink-0" />
              <span className="truncate">{file.name}</span>
            </div>
          )}
          <Input
            id="resume-file"
            type="file"
            accept={RESUME_ACCEPT}
            onChange={handleFileChange}
            required
          />
          {fileError && <p className="text-xs font-medium text-destructive">{fileError}</p>}
        </div>

        {error && <p className="text-xs font-medium text-destructive">{error}</p>}

        <DialogFooter>
          <Button type="submit" disabled={saving || !file}>
            {saving ? "Uploading…" : "Upload"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

"use client";

import { Award, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  addCertification,
  deleteCertification,
  updateCertification,
  type CertificationInput,
} from "@/lib/api/coach-profile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionCard } from "@/features/dashboard/section-card";
import type { CoachProfile } from "@/lib/api/types";

type Certification = CoachProfile["certifications"][number];

export function CertificationsSection({
  certifications,
}: {
  certifications: Certification[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Certification | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { deletingId, remove } = useDeleteAction("Remove this certification?");

  return (
    <SectionCard
      title="Certifications"
      actions={
        <Button
          variant="secondary"
          size="icon-sm"
          className="shadow-md"
          aria-label="Add certification"
          onClick={() => {
            setEditing(null);
            setFormKey((key) => key + 1);
            setOpen(true);
          }}
        >
          <Plus />
        </Button>
      }
    >
      {certifications.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add coaching certifications, licenses, or courses you&apos;ve completed.
        </p>
      ) : (
        <ul className="space-y-4">
          {certifications.map((cert) => (
            <li key={cert.id} className="group flex gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Award className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{cert.title}</p>
                  <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit certification"
                      onClick={() => {
                        setEditing(cert);
                        setFormKey((key) => key + 1);
                        setOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete certification"
                      disabled={deletingId === cert.id}
                      onClick={() => remove(cert.id, () => deleteCertification(cert.id))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                {(cert.issuer || cert.issueYear) && (
                  <p className="text-sm text-muted-foreground">
                    {[cert.issuer, cert.issueYear].filter(Boolean).join(" · ")}
                  </p>
                )}
                {cert.credentialUrl && (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    View credential
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <CertificationFormDialog
        key={formKey}
        open={open}
        onOpenChange={setOpen}
        editing={editing}
      />
    </SectionCard>
  );
}

function CertificationFormDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Certification | null;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [issuer, setIssuer] = useState(editing?.issuer ?? "");
  const [issueYear, setIssueYear] = useState(editing?.issueYear ? String(editing.issueYear) : "");
  const [credentialUrl, setCredentialUrl] = useState(editing?.credentialUrl ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: CertificationInput = {
      title,
      issuer: issuer || null,
      issueYear: issueYear ? Number(issueYear) : null,
      credentialUrl: credentialUrl || null,
    };

    void save(() =>
      editing ? updateCertification(editing.id, input) : addCertification(input)
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit certification" : "Add certification"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="cert-title">Title</Label>
            <Input
              id="cert-title"
              placeholder="e.g. BWF Level 2 Coaching Certificate"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cert-issuer">Issuer (optional)</Label>
            <Input
              id="cert-issuer"
              placeholder="e.g. Badminton World Federation"
              value={issuer}
              onChange={(event) => setIssuer(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cert-year">Year (optional)</Label>
            <Input
              id="cert-year"
              type="number"
              min={1950}
              max={2100}
              value={issueYear}
              onChange={(event) => setIssueYear(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cert-url">Credential URL (optional)</Label>
            <Input
              id="cert-url"
              placeholder="https://…"
              value={credentialUrl}
              onChange={(event) => setCredentialUrl(event.target.value)}
            />
          </div>

          {error && <p className="text-xs font-medium text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

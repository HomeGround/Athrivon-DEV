"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// The two mutation patterns every dashboard edit dialog shares: run an API
// call, refresh the server-rendered data, then close the dialog (save) or
// clear the in-flight marker (delete). Centralised so each section component
// only declares *what* to save, not the status/error plumbing.

// How long the "saved" confirmation stays true before reverting the button
// to its resting label — long enough to read, short enough that it doesn't
// look stuck if the user starts editing again right after.
const SAVED_CONFIRMATION_MS = 2500;

export interface SaveAction {
  /** True while the save is in flight — disable the submit button on this. */
  saving: boolean;
  /** True for a few seconds right after a successful save — show a "Saved" confirmation on this. */
  saved: boolean;
  /** Error message from the last failed save, or null. */
  error: string | null;
  /** Runs the API call; on success refreshes server data and calls onSuccess. */
  save: (action: () => Promise<unknown>) => Promise<void>;
}

export function useSaveAction(onSuccess?: () => void): SaveAction {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (savedTimeoutRef.current) clearTimeout(savedTimeoutRef.current);
  }, []);

  async function save(action: () => Promise<unknown>) {
    setSaving(true);
    setError(null);
    setSaved(false);
    if (savedTimeoutRef.current) clearTimeout(savedTimeoutRef.current);

    try {
      await action();
      router.refresh();
      setSaved(true);
      savedTimeoutRef.current = setTimeout(() => setSaved(false), SAVED_CONFIRMATION_MS);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return { saving, saved, error, save };
}

export interface DeleteAction {
  /** The id currently being deleted, or null — disable that row's button. */
  deletingId: string | null;
  /** Asks for confirmation, runs the delete, then refreshes server data. */
  remove: (id: string, action: () => Promise<unknown>) => Promise<void>;
}

export function useDeleteAction(confirmMessage: string): DeleteAction {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function remove(id: string, action: () => Promise<unknown>) {
    if (!window.confirm(confirmMessage)) return;
    setDeletingId(id);
    try {
      await action();
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return { deletingId, remove };
}

export interface ConfirmDeleteAction {
  /** The id currently being deleted, or null — disable that row's button. */
  deletingId: string | null;
  /** Opens the confirmation dialog for this id/action, instead of window.confirm. */
  requestDelete: (id: string, action: () => Promise<unknown>) => void;
  /** Spread onto a <ConfirmDialog> to wire it up — title/description come from the hook call. */
  dialogProps: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    onConfirm: () => void;
    confirming: boolean;
  };
}

/** Same delete-with-confirmation flow as useDeleteAction, but confirming via an in-app <ConfirmDialog> instead of window.confirm. */
export function useConfirmDeleteAction(title: string, description?: string): ConfirmDeleteAction {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => Promise<unknown>) | null>(null);

  function requestDelete(id: string, action: () => Promise<unknown>) {
    setPendingId(id);
    setPendingAction(() => action);
    setOpen(true);
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setPendingId(null);
      setPendingAction(null);
    }
  }

  async function onConfirm() {
    if (!pendingAction || pendingId === null) return;
    const id = pendingId;
    setOpen(false);
    setDeletingId(id);
    try {
      await pendingAction();
      router.refresh();
    } finally {
      setDeletingId(null);
      setPendingId(null);
      setPendingAction(null);
    }
  }

  return {
    deletingId,
    requestDelete,
    dialogProps: { open, onOpenChange, title, description, onConfirm, confirming: deletingId !== null },
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function changeRequestDecisionEmail(input: {
  coachName: string;
  sportName: string;
  levelName: string;
  approved: boolean;
  version?: string;
  accepted: number;
  rejected: number;
  adminNote?: string | null;
}): { subject: string; html: string } {
  const where = `${escapeHtml(input.sportName)} · ${escapeHtml(input.levelName)}`;
  const note = input.adminNote
    ? `<p><strong>Note from the admin:</strong><br>${escapeHtml(input.adminNote).replace(/\n/g, "<br>")}</p>`
    : "";

  if (input.approved) {
    return {
      subject: `Your change request was approved — ${input.sportName} · ${input.levelName}`,
      html: `
        <p>Hi ${escapeHtml(input.coachName)},</p>
        <p>Your requested changes to <strong>${where}</strong> were approved.
        ${input.accepted} change${input.accepted === 1 ? "" : "s"} accepted${
          input.rejected
            ? `, ${input.rejected} not accepted (the admin's original ${input.rejected === 1 ? "value stays" : "values stay"} for ${input.rejected === 1 ? "that one" : "those"})`
            : ""
        }.</p>
        <p>This is now your own version${input.version ? ` (${escapeHtml(input.version)})` : ""} of the level; other coaches keep the original.</p>
        ${note}
        <p>— The Athrivon team</p>
      `,
    };
  }
  return {
    subject: `Your change request was sent back — ${input.sportName} · ${input.levelName}`,
    html: `
      <p>Hi ${escapeHtml(input.coachName)},</p>
      <p>Your requested changes to <strong>${where}</strong> were sent back, so nothing was changed.</p>
      ${note}
      <p>You can adjust the request and send it again from the app.</p>
      <p>— The Athrivon team</p>
    `,
  };
}

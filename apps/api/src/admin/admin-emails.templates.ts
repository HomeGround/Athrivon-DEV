function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function adminInviteEmail(input: {
  inviterName: string;
  link: string;
  expiresInMinutes: number;
}): { subject: string; html: string } {
  return {
    subject: "You've been invited to the Athrivon admin — Athrivon",
    html: `
      <p>Hi,</p>
      <p><strong>${escapeHtml(input.inviterName)}</strong> invited you to be an admin on Athrivon.</p>
      <p><a href="${escapeHtml(input.link)}">Accept the invite and set your password</a></p>
      <p>This link works once and expires in ${input.expiresInMinutes} minutes.
      After setting a password you'll be asked to connect an authenticator app
      (Google Authenticator, Microsoft Authenticator or similar) — it's required for every admin.</p>
      <p>If the link has expired, ask the admin who invited you to send it again.
      If you weren't expecting this, you can ignore this email.</p>
      <p>— The Athrivon team</p>
    `,
  };
}

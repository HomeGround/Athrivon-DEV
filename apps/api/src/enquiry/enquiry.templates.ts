import type { ProgramEnquiry } from "@prisma/client";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function submitterConfirmationEmail(enquiry: ProgramEnquiry): { subject: string; html: string } {
  return {
    subject: "We've received your program enquiry — Athrivon",
    html: `
      <p>Hi ${escapeHtml(enquiry.fullName)},</p>
      <p>Thanks for your interest in <strong>${escapeHtml(enquiry.sport)}</strong> programs with Athrivon.
      Our team will reach out to you within 24 hours with personalized recommendations.</p>
      <p><strong>What you told us:</strong></p>
      <ul>
        <li>Sport: ${escapeHtml(enquiry.sport)}</li>
        <li>Skill level: ${escapeHtml(enquiry.skillLevel)}</li>
        <li>Preferred location: ${escapeHtml(enquiry.preferredLocation)}</li>
        ${enquiry.message ? `<li>Message: ${escapeHtml(enquiry.message)}</li>` : ""}
      </ul>
      <p>— The Athrivon team</p>
    `,
  };
}

export function teamNotificationEmail(enquiry: ProgramEnquiry): { subject: string; html: string } {
  return {
    subject: `New program enquiry — ${enquiry.fullName} (${enquiry.sport})`,
    html: `
      <p>New program enquiry submitted on the landing page:</p>
      <ul>
        <li>Name: ${escapeHtml(enquiry.fullName)}</li>
        <li>Mobile: ${escapeHtml(enquiry.mobile)}</li>
        <li>Email: ${escapeHtml(enquiry.email)}</li>
        <li>Sport: ${escapeHtml(enquiry.sport)}</li>
        <li>Skill level: ${escapeHtml(enquiry.skillLevel)}</li>
        <li>Preferred location: ${escapeHtml(enquiry.preferredLocation)}</li>
        ${enquiry.message ? `<li>Message: ${escapeHtml(enquiry.message)}</li>` : ""}
      </ul>
    `,
  };
}

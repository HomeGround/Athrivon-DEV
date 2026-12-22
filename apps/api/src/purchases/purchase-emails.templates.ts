function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function rupees(minor: number, currency: string): string {
  const amount = (minor / 100).toLocaleString("en-IN", {
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return currency === "INR" ? `₹${amount}` : `${amount} ${currency}`;
}

export function enrollmentReceiptEmail(input: {
  payerName: string;
  athleteName: string;
  programName: string;
  coachName: string;
  totalSessions: number;
  totalWeeks: number;
  paidMinor: number;
  discountMinor: number;
  currency: string;
  receiptRef: string | null;
}): { subject: string; html: string } {
  const paid = rupees(input.paidMinor, input.currency);
  const discount =
    input.discountMinor > 0
      ? `<tr><td>Promo discount</td><td>−${rupees(input.discountMinor, input.currency)}</td></tr>`
      : "";
  return {
    subject: `You're enrolled — ${input.programName}`,
    html: `
      <p>Hi ${escapeHtml(input.payerName)},</p>
      <p>Payment of <strong>${paid}</strong> received.
      <strong>${escapeHtml(input.athleteName)}</strong> is enrolled in
      <strong>${escapeHtml(input.programName)}</strong> with coach
      ${escapeHtml(input.coachName)}.</p>
      <table cellpadding="4">
        <tr><td>Sessions</td><td>${input.totalSessions} over ${input.totalWeeks} weeks</td></tr>
        ${discount}
        <tr><td>Total paid</td><td>${paid}</td></tr>
        ${input.receiptRef ? `<tr><td>Payment reference</td><td>${escapeHtml(input.receiptRef)}</td></tr>` : ""}
      </table>
      <p>Open the Athrivon app and book your sessions from ${escapeHtml(input.coachName)}'s open times.</p>
    `,
  };
}

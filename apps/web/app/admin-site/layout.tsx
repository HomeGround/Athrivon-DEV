import type { Metadata } from "next";

// Served only on the admin host (see proxy.ts). It inherits the root layout
// (fonts, dark theme) but none of the public site's header/footer, which live
// in app/(landing)/layout.tsx.
export const metadata: Metadata = {
  title: { default: "Athrivon Admin", template: "%s · Athrivon Admin" },
  description: "Athrivon administration",
  robots: { index: false, follow: false },
  // Invite links carry a one-time token in the query string.
  referrer: "no-referrer",
};

export default function AdminSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

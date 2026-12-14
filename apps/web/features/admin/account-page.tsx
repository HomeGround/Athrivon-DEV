"use client";

import { LogOut } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { signOutAdmin } from "@/lib/admin/session";
import { useAdmin } from "./admin-context";

export function AccountPage() {
  const me = useAdmin();

  const rows: [string, React.ReactNode][] = [
    ["Name", me.fullName],
    ["Email", me.email],
    ["Role", me.isRootAdmin ? <Badge key="role">Root admin</Badge> : <Badge key="role" variant="outline">Admin</Badge>],
    ["Two-factor authentication", me.mfa.verified ? "Verified for this session" : "Not verified"],
  ];

  return (
    <>
      <PageHeader title="Account" description="The admin account you're signed in with." />
      <Card className="max-w-xl">
        <CardContent>
          <dl className="divide-y divide-border">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3 text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <Button variant="outline" className="mt-4" onClick={() => void signOutAdmin()}>
            <LogOut /> Sign out
          </Button>
        </CardContent>
      </Card>
    </>
  );
}

import { DummyNotice } from "@/components/admin/dummy-notice";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";

// DUMMY DATA — replace with the coaches API once it exists.
const COACHES = [
  { id: "k1", name: "Arjun Mehta", city: "Bengaluru", sport: "Football", status: "Approved" },
  { id: "k2", name: "Priya Nair", city: "Kochi", sport: "Badminton", status: "Approved" },
  { id: "k3", name: "Rohan Das", city: "Pune", sport: "Swimming", status: "Pending" },
];

export function CoachesPage() {
  return (
    <>
      <PageHeader title="Coaches" description="Coach applications and profiles." />
      <DummyNotice>Coach management isn&apos;t available from the API yet; the rows below are examples only.</DummyNotice>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">City</th>
              <th className="px-3 py-2 font-medium">Sport</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {COACHES.map((row) => (
              <tr key={row.id}>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2">{row.city}</td>
                <td className="px-3 py-2">{row.sport}</td>
                <td className="px-3 py-2">
                  <Badge variant="outline">{row.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

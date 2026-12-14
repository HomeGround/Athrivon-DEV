import { DummyNotice } from "@/components/admin/dummy-notice";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";

// DUMMY DATA — replace with the curricula API once it exists.
const CURRICULA = [
  { id: "c1", name: "Beginner Football Fundamentals", sport: "Football", coach: "Arjun Mehta", status: "Published" },
  { id: "c2", name: "Junior Badminton Drills", sport: "Badminton", coach: "Priya Nair", status: "Draft" },
  { id: "c3", name: "Swim Stroke Technique", sport: "Swimming", coach: "Rohan Das", status: "In review" },
];

export function CurriculaPage() {
  return (
    <>
      <PageHeader title="Curricula" description="Programs and curricula created by coaches." />
      <DummyNotice>The curricula API is still being built; the rows below are examples only.</DummyNotice>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Sport</th>
              <th className="px-3 py-2 font-medium">Coach</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {CURRICULA.map((row) => (
              <tr key={row.id}>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2">{row.sport}</td>
                <td className="px-3 py-2">{row.coach}</td>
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

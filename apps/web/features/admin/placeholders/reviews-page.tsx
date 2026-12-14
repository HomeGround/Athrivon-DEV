import { DummyNotice } from "@/components/admin/dummy-notice";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// DUMMY DATA — replace with the change-requests API once it exists.
const REVIEWS = [
  { id: "r1", title: "Update to “Junior Badminton Drills”", by: "Priya Nair", submitted: "2 hours ago" },
  { id: "r2", title: "New curriculum “Swim Stroke Technique”", by: "Rohan Das", submitted: "Yesterday" },
  { id: "r3", title: "Pricing change on “Beginner Football Fundamentals”", by: "Arjun Mehta", submitted: "3 days ago" },
];

export function ReviewsPage() {
  return (
    <>
      <PageHeader title="Reviews" description="Change requests waiting for an admin decision." />
      <DummyNotice>The change-requests API is still being built; nothing here is real and the buttons do nothing.</DummyNotice>
      <div className="space-y-3">
        {REVIEWS.map((review) => (
          <Card key={review.id}>
            <CardHeader>
              <CardTitle>{review.title}</CardTitle>
              <CardDescription>
                Requested by {review.by} · {review.submitted}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button size="sm" disabled>
                Approve
              </Button>
              <Button size="sm" variant="outline" disabled>
                Reject
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

import { Building2, MapPin, Users } from "lucide-react";
import { WhyUsDetailPage } from "@/features/landing/why-us-detail";

export function FacilitiesPage() {
  return (
    <WhyUsDetailPage
      eyebrow="For Facilities"
      title="The Right Place to Perform"
      subtitle="Turn your space into a thriving sports destination."
      intro={
        <p>
          Across cities, enormous amounts of sports infrastructure already
          exists — courts, fields, and facilities that often sit underused.
          Athrivon connects your space with athletes who want to train and
          coaches who want to teach.
        </p>
      }
      sections={[
        {
          icon: Building2,
          title: "Make Your Space Matter",
          body: (
            <p>
              Turn your venue into a structured training destination instead of
              an empty court between bookings.
            </p>
          ),
          checklist: [
            "Athletes who want to learn",
            "Coaches who want to teach",
            "Communities that want to play",
          ],
        },
        {
          icon: MapPin,
          title: "The Right Place to Perform",
          body: (
            <p>
              Athrivon brings structured, academy-level training to convenient
              neighbourhood venues — reducing commute times and making quality
              coaching more accessible for the athletes who train at your
              facility.
            </p>
          ),
        },
        {
          icon: Users,
          title: "Build a Community Around Your Courts",
          body: (
            <p>
              When sports become accessible within a neighbourhood, courts turn
              into gathering places — children play together, parents connect,
              and your facility becomes part of the community.
            </p>
          ),
        },
      ]}
      ctaHeading="Ready to list your facility?"
      ctaHref="/sign-up?role=venue"
      ctaLabel="Join as a Facility"
    />
  );
}

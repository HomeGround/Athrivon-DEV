"use client";

import { useEffect, useRef, useState } from "react";
import { AboutSection } from "./about-section";
import { AchievementsSection } from "./achievements-section";
import { CertificationsSection } from "./certifications-section";
import { ExperienceSection } from "./experience-section";
import { MediaGallerySection } from "./media-gallery-section";
import { ProfileHeaderCard } from "./profile-header-card";
import { ProgramsAssociated } from "./programs-associated";
import { ResumeSection } from "./resume-section";
import { SkillsSection } from "./skills-section";
import { SportsSection } from "./sports-section";
import { TestimonialsSection } from "./testimonials-section";
import type { City, CoachProfile, Neighborhood, Sport } from "@/lib/api/types";
import { VenuesAssociated } from "./venues-associated";

// CSS alone can't reliably match the sidebar's height to the main column:
// a grid's auto-sized row is sized by each item's content-based height, so a
// flex child that could shrink (flex-1 + min-h-0) never actually gets
// clipped by its sibling column — the whole row just grows to fit everything
// and internal scrolling never engages. Measuring the main column's real
// height and applying it directly is the reliable way to cap the sidebar —
// its two cards then split that height evenly (both are lg:flex-1), so their
// combined span still runs from the hero's top to the testimonials' bottom.
export function CoachPortfolio({
  profile,
  fullName,
  email,
  mobile,
  sportOptions,
  cityOptions,
  neighborhoodOptions,
}: {
  profile: CoachProfile;
  fullName: string;
  email: string;
  mobile: string | null;
  /** The platform's active sport catalog, for the sports section's add/edit form. */
  sportOptions: Sport[];
  /** The platform's active city catalog, for the header's city picker. */
  cityOptions: City[];
  /** The platform's active neighborhood catalog, scoped client-side to the coach's own city for the serviceable areas picker. */
  neighborhoodOptions: Neighborhood[];
}) {
  const mainRef = useRef<HTMLDivElement>(null);
  const [sidebarHeight, setSidebarHeight] = useState<number | null>(null);

  useEffect(() => {
    const mainEl = mainRef.current;
    if (!mainEl) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");

    function measure() {
      setSidebarHeight(desktopQuery.matches ? (mainEl?.offsetHeight ?? null) : null);
    }

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(mainEl);
    desktopQuery.addEventListener("change", measure);

    return () => {
      resizeObserver.disconnect();
      desktopQuery.removeEventListener("change", measure);
    };
  }, []);

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 pb-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start xl:max-w-[1320px]">
      <div ref={mainRef} className="min-w-0 space-y-6">
        <ProfileHeaderCard
          profile={profile}
          fullName={fullName}
          email={email}
          mobile={mobile}
          cityOptions={cityOptions}
          neighborhoodOptions={neighborhoodOptions}
        />
        <AboutSection bio={profile.bio} />
        <ResumeSection resumeUrl={profile.resumeUrl} resumeFileName={profile.resumeFileName} />
        <SportsSection sports={profile.sports} sportOptions={sportOptions} />
        <ExperienceSection experiences={profile.experiences} />
        <CertificationsSection certifications={profile.certifications} />
        <SkillsSection skills={profile.skills} />
        <AchievementsSection achievements={profile.achievements} />
        <MediaGallerySection mediaItems={profile.mediaItems} />
        <TestimonialsSection feedback={profile.feedback} />
      </div>

      <aside
        className="flex flex-col gap-6 lg:min-h-0"
        style={sidebarHeight ? { height: sidebarHeight } : undefined}
      >
        <ProgramsAssociated programs={profile.programs} />
        <VenuesAssociated />
      </aside>
    </div>
  );
}

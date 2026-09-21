"use client";

import { VenueGeneralAmenitiesSection } from "./venue-general-amenities-section";
import { VenueDescriptionSection } from "./venue-description-section";
import { VenueMediaGallerySection } from "./venue-media-gallery-section";
import { VenueProfileHeaderCard } from "./venue-profile-header-card";
import { VenueSportsSection } from "./venue-sports-section";
import type { City, Sport, VenueProfile } from "@/lib/api/types";

export function VenuePortfolio({
  profile,
  fullName,
  email,
  mobile,
  sportOptions,
  cityOptions,
}: {
  profile: VenueProfile;
  fullName: string;
  email: string;
  mobile: string | null;
  /** The platform's active sport catalog, for the sports section's add/edit form. */
  sportOptions: Sport[];
  /** The platform's active city catalog, for the header's city picker. */
  cityOptions: City[];
}) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-16">
      <VenueProfileHeaderCard
        profile={profile}
        fullName={fullName}
        email={email}
        mobile={mobile}
        cityOptions={cityOptions}
      />
      <VenueDescriptionSection description={profile.description} />
      <VenueSportsSection sports={profile.sportsSupported} sportOptions={sportOptions} />
      <VenueGeneralAmenitiesSection amenities={profile.amenities} />
      <VenueMediaGallerySection mediaItems={profile.mediaItems} />
    </div>
  );
}

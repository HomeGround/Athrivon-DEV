// Static placeholder data for the coach-availability drill-down page
// (/coach-availability?coachId=...). No facility/booking backend exists yet
// — facilities and slots are derived deterministically per coach (same
// coach always yields the same data) rather than hand-authored one by one.

import { cityOptions } from "@/lib/constants";
import type { DemoCoachListing } from "./coaches";

export interface AvailabilitySlot {
  id: string;
  time: string;
  days: string;
  spotsLeft: number | null; // null means fully booked
}

export interface CoachFacility {
  id: string;
  name: string;
  city: string;
  bannerUrl: string;
  openSpots: number;
  totalSpots: number;
  pricePerSession: number;
  slots: AvailabilitySlot[];
}

export const facilityNames = [
  "Sports Arena Central",
  "City Sports Complex",
  "Champions Training Hub",
  "Victory Sports Club",
  "Elite Performance Center",
  "Prime Athletic Arena",
  "Metro Sports Academy",
  "Summit Training Grounds",
];

const slotTemplates = [
  { time: "6:00 AM – 7:00 AM", days: "Mon, Wed, Fri" },
  { time: "7:00 PM – 8:00 PM", days: "Mon, Wed, Fri" },
  { time: "5:30 PM – 6:30 PM", days: "Tue, Thu" },
  { time: "8:00 AM – 9:30 AM", days: "Sat, Sun" },
];

function seedFrom(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getFacilitiesForCoach(coach: DemoCoachListing): CoachFacility[] {
  const seed = seedFrom(coach.id);
  const secondCity = cityOptions.find((city) => city !== coach.city) ?? coach.city;

  return [0, 1].map((index) => {
    const localSeed = seed + index * 97;
    const totalSpots = 30 + (localSeed % 20);
    const openSpots = 10 + (localSeed % (totalSpots - 8));
    const pricePerSession = 500 + (localSeed % 12) * 50;
    const name = facilityNames[(seed + index * 5) % facilityNames.length];
    const city = index === 0 ? coach.city : secondCity;

    const slots: AvailabilitySlot[] = slotTemplates.map((template, slotIndex) => {
      const slotSeed = localSeed + slotIndex * 13;
      const isFull = slotSeed % 5 === 0;
      return {
        id: `${coach.id}-facility-${index}-slot-${slotIndex}`,
        time: template.time,
        days: template.days,
        spotsLeft: isFull ? null : 5 + (slotSeed % 10),
      };
    });

    return {
      id: `${coach.id}-facility-${index}`,
      name,
      city,
      bannerUrl: `https://picsum.photos/seed/${coach.id}-facility-${index}/400/400`,
      openSpots,
      totalSpots,
      pricePerSession,
      slots,
    };
  });
}

// Static placeholder data for the profile sidebar's Venues Near You section.
// No backend endpoint or DB table exists for this yet — it's demo-only
// content until venue discovery is built for real.

export interface DemoVenue {
  id: string;
  name: string;
  location: string;
  distanceKm: number;
  facilities: string[];
}

export const demoVenues: DemoVenue[] = [
  {
    id: "venue-1",
    name: "Ace Sports Arena",
    location: "Gachibowli, Hyderabad",
    distanceKm: 2.3,
    facilities: ["Badminton", "Tennis"],
  },
  {
    id: "venue-2",
    name: "SmashPoint Academy",
    location: "Madhapur, Hyderabad",
    distanceKm: 5.6,
    facilities: ["Badminton", "Table Tennis"],
  },
  {
    id: "venue-3",
    name: "Greenfield Turf Club",
    location: "Kondapur, Hyderabad",
    distanceKm: 4.1,
    facilities: ["Football", "Basketball"],
  },
  {
    id: "venue-4",
    name: "Elite Fitness Court",
    location: "Jubilee Hills, Hyderabad",
    distanceKm: 6.8,
    facilities: ["Basketball", "Badminton"],
  },
  {
    id: "venue-5",
    name: "Riverside Racquet Club",
    location: "Banjara Hills, Hyderabad",
    distanceKm: 3.4,
    facilities: ["Tennis", "Pickleball"],
  },
  {
    id: "venue-6",
    name: "Skyline Swim Academy",
    location: "Begumpet, Hyderabad",
    distanceKm: 7.9,
    facilities: ["Swimming"],
  },
  {
    id: "venue-7",
    name: "Champions Billiards Lounge",
    location: "Somajiguda, Hyderabad",
    distanceKm: 8.5,
    facilities: ["Billiards"],
  },
  {
    id: "venue-8",
    name: "Rollerdrome Sports Hub",
    location: "Kukatpally, Hyderabad",
    distanceKm: 9.2,
    facilities: ["Roller Skating", "Basketball"],
  },
  {
    id: "venue-9",
    name: "Victory Badminton Center",
    location: "Miyapur, Hyderabad",
    distanceKm: 10.4,
    facilities: ["Badminton"],
  },
  {
    id: "venue-10",
    name: "Metro Pickleball Courts",
    location: "Kokapet, Hyderabad",
    distanceKm: 6.1,
    facilities: ["Pickleball", "Tennis"],
  },
  {
    id: "venue-11",
    name: "Horizon Aquatic Center",
    location: "Nallagandla, Hyderabad",
    distanceKm: 7.3,
    facilities: ["Swimming"],
  },
  {
    id: "venue-12",
    name: "Prime Basketball Court",
    location: "Manikonda, Hyderabad",
    distanceKm: 5.0,
    facilities: ["Basketball"],
  },
  {
    id: "venue-13",
    name: "Sunrise Sports Complex",
    location: "Alwal, Secunderabad",
    distanceKm: 12.6,
    facilities: ["Football", "Tennis", "Badminton"],
  },
  {
    id: "venue-14",
    name: "Crown Table Tennis Club",
    location: "Ameerpet, Hyderabad",
    distanceKm: 8.8,
    facilities: ["Table Tennis"],
  },
  {
    id: "venue-15",
    name: "Falcon Roller Rink",
    location: "Uppal, Hyderabad",
    distanceKm: 11.7,
    facilities: ["Roller Skating"],
  },
  {
    id: "venue-16",
    name: "Grand Slam Tennis Academy",
    location: "Kompally, Hyderabad",
    distanceKm: 13.2,
    facilities: ["Tennis"],
  },
];

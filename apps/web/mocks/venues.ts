// Static placeholder data for the profile sidebar's Venues Associated
// section. No backend endpoint or DB table exists for this yet — it's
// demo-only content until real coach-venue associations are built.

export interface DemoVenue {
  id: string;
  name: string;
  location: string;
  facilities: string[];
}

export const demoVenues: DemoVenue[] = [
  {
    id: "venue-1",
    name: "Ace Sports Arena",
    location: "Gachibowli, Hyderabad",
    facilities: ["Badminton", "Tennis"],
  },
  {
    id: "venue-2",
    name: "SmashPoint Academy",
    location: "Madhapur, Hyderabad",
    facilities: ["Badminton", "Table Tennis"],
  },
  {
    id: "venue-3",
    name: "Greenfield Turf Club",
    location: "Kondapur, Hyderabad",
    facilities: ["Football", "Basketball"],
  },
  {
    id: "venue-4",
    name: "Elite Fitness Court",
    location: "Jubilee Hills, Hyderabad",
    facilities: ["Basketball", "Badminton"],
  },
  {
    id: "venue-5",
    name: "Riverside Racquet Club",
    location: "Banjara Hills, Hyderabad",
    facilities: ["Tennis", "Pickleball"],
  },
  {
    id: "venue-6",
    name: "Skyline Swim Academy",
    location: "Begumpet, Hyderabad",
    facilities: ["Swimming"],
  },
  {
    id: "venue-7",
    name: "Champions Billiards Lounge",
    location: "Somajiguda, Hyderabad",
    facilities: ["Billiards"],
  },
  {
    id: "venue-8",
    name: "Rollerdrome Sports Hub",
    location: "Kukatpally, Hyderabad",
    facilities: ["Roller Skating", "Basketball"],
  },
  {
    id: "venue-9",
    name: "Victory Badminton Center",
    location: "Miyapur, Hyderabad",
    facilities: ["Badminton"],
  },
  {
    id: "venue-10",
    name: "Metro Pickleball Courts",
    location: "Kokapet, Hyderabad",
    facilities: ["Pickleball", "Tennis"],
  },
  {
    id: "venue-11",
    name: "Horizon Aquatic Center",
    location: "Nallagandla, Hyderabad",
    facilities: ["Swimming"],
  },
  {
    id: "venue-12",
    name: "Prime Basketball Court",
    location: "Manikonda, Hyderabad",
    facilities: ["Basketball"],
  },
  {
    id: "venue-13",
    name: "Sunrise Sports Complex",
    location: "Alwal, Secunderabad",
    facilities: ["Football", "Tennis", "Badminton"],
  },
  {
    id: "venue-14",
    name: "Crown Table Tennis Club",
    location: "Ameerpet, Hyderabad",
    facilities: ["Table Tennis"],
  },
  {
    id: "venue-15",
    name: "Falcon Roller Rink",
    location: "Uppal, Hyderabad",
    facilities: ["Roller Skating"],
  },
  {
    id: "venue-16",
    name: "Grand Slam Tennis Academy",
    location: "Kompally, Hyderabad",
    facilities: ["Tennis"],
  },
];

// Static placeholder data for the public "Elite coaches" directory
// (/coaches) and the public coach profile page (/coach-profile). No
// coach-search backend exists yet — this stands in for a real
// listing/ranking API until the marketplace side of the platform is built.
// Photos are pulled from public placeholder-image services (i.pravatar.cc /
// picsum.photos) rather than real coach photography.
//
// The profile fields below (bio/skills/experiences/certifications/
// achievements/mediaItems) intentionally mirror the shape of the real,
// DB-backed CoachProfile sub-types (see lib/api/types.ts) so that swapping
// this file out for a real API response later is a like-for-like change,
// not a redesign.

export interface DemoExperience {
  id: string;
  title: string;
  organization: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  description: string | null;
}

export interface DemoCertification {
  id: string;
  title: string;
  issuer: string | null;
  issueYear: number | null;
  credentialUrl: string | null;
}

export interface DemoAchievement {
  id: string;
  title: string;
  year: number | null;
  description: string | null;
}

export interface DemoMediaItem {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  caption: string | null;
}

export interface DemoCoachListing {
  id: string;
  name: string;
  sport: string;
  city: string;
  neighborhood: string;
  facility: string;
  rating: number;
  reviewCount: number;
  experienceYears: number;
  pricePerSession: number;
  verified: boolean;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
  skills: string[];
  experiences: DemoExperience[];
  certifications: DemoCertification[];
  achievements: DemoAchievement[];
  mediaItems: DemoMediaItem[];
}

/** Three deterministic gallery photos per coach, seeded off their id/sport. */
function mediaFor(coachId: string, sportSlug: string): DemoMediaItem[] {
  return [
    {
      id: `${coachId}-media-1`,
      url: `https://picsum.photos/seed/${coachId}-${sportSlug}-session/500/500`,
      type: "IMAGE",
      caption: "Coaching a session",
    },
    {
      id: `${coachId}-media-2`,
      url: `https://picsum.photos/seed/${coachId}-${sportSlug}-drill/500/500`,
      type: "IMAGE",
      caption: "Drill work with students",
    },
    {
      id: `${coachId}-media-3`,
      url: `https://picsum.photos/seed/${coachId}-${sportSlug}-group/500/500`,
      type: "IMAGE",
      caption: "With the training group",
    },
  ];
}

export const demoCoachListings: DemoCoachListing[] = [
  {
    id: "coach-1",
    name: "Ravi Kumar",
    sport: "Badminton",
    city: "Bangalore",
    neighborhood: "Koramangala",
    facility: "Koramangala Sports Complex",
    rating: 4.9,
    reviewCount: 87,
    experienceYears: 12,
    pricePerSession: 900,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=12",
    bannerUrl: "https://picsum.photos/seed/coach-1-badminton/600/300",
    bio: "Ravi is a former national-level badminton player who has spent the last decade coaching players of every level, from complete beginners to state-ranked juniors. He's known for building strong fundamentals — footwork, grip, and court awareness — before anything else.",
    skills: ["Footwork Drills", "Singles Strategy", "Doubles Strategy", "Match Analysis"],
    experiences: [
      {
        id: "coach-1-exp-1",
        title: "Head Coach",
        organization: "Koramangala Badminton Academy",
        location: "Bangalore",
        startDate: "2018-06-01",
        endDate: null,
        description: "Leads a squad of 40+ junior and adult players across beginner to competitive levels.",
      },
      {
        id: "coach-1-exp-2",
        title: "Assistant Coach",
        organization: "Karnataka State Badminton Association",
        location: "Bangalore",
        startDate: "2014-01-01",
        endDate: "2018-05-01",
        description: "Supported state-level training camps for junior players.",
      },
    ],
    certifications: [
      {
        id: "coach-1-cert-1",
        title: "BWF Level 2 Coaching Certificate",
        issuer: "Badminton World Federation",
        issueYear: 2017,
        credentialUrl: null,
      },
    ],
    achievements: [
      {
        id: "coach-1-ach-1",
        title: "Coached 3 players to state-level championship wins",
        year: 2022,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-1", "badminton"),
  },
  {
    id: "coach-2",
    name: "Priya Singh",
    sport: "Swimming",
    city: "Mumbai",
    neighborhood: "Bandra",
    facility: "Bandra Sports Complex",
    rating: 4.8,
    reviewCount: 64,
    experienceYears: 8,
    pricePerSession: 750,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=47",
    bannerUrl: "https://picsum.photos/seed/coach-2-swimming/600/300",
    bio: "Priya specializes in teaching swimming from the ground up — water confidence for young beginners through to stroke correction and endurance training for competitive swimmers.",
    skills: ["Water Safety", "Stroke Correction", "Endurance Training", "Beginner Coaching"],
    experiences: [
      {
        id: "coach-2-exp-1",
        title: "Swim Coach",
        organization: "Bandra Aquatics Club",
        location: "Mumbai",
        startDate: "2019-03-01",
        endDate: null,
        description: "Runs beginner and intermediate swim programs for children and adults.",
      },
    ],
    certifications: [
      {
        id: "coach-2-cert-1",
        title: "Swimming Coach Certification",
        issuer: "Swimming Federation of India",
        issueYear: 2018,
        credentialUrl: null,
      },
    ],
    achievements: [
      {
        id: "coach-2-ach-1",
        title: "Trained 2 swimmers who qualified for state meets",
        year: 2021,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-2", "swimming"),
  },
  {
    id: "coach-3",
    name: "Ananya Krishnan",
    sport: "Table Tennis",
    city: "Chennai",
    neighborhood: "Adyar",
    facility: "Adyar Sports Complex",
    rating: 4.8,
    reviewCount: 58,
    experienceYears: 7,
    pricePerSession: 650,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=45",
    bannerUrl: "https://picsum.photos/seed/coach-3-table-tennis/600/300",
    bio: "Ananya played competitive table tennis through college and now coaches players looking to sharpen their technique and tactical game, with a focus on serve variation and rally control.",
    skills: ["Serve Technique", "Rally Control", "Footwork", "Junior Coaching"],
    experiences: [
      {
        id: "coach-3-exp-1",
        title: "Table Tennis Coach",
        organization: "Adyar Sports Complex",
        location: "Chennai",
        startDate: "2020-01-01",
        endDate: null,
        description: "Coaches junior and adult players in individual and group sessions.",
      },
    ],
    certifications: [
      {
        id: "coach-3-cert-1",
        title: "Table Tennis Federation of India Level 1",
        issuer: "Table Tennis Federation of India",
        issueYear: 2019,
        credentialUrl: null,
      },
    ],
    achievements: [
      {
        id: "coach-3-ach-1",
        title: "Runner-up, State Table Tennis Championship",
        year: 2016,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-3", "table-tennis"),
  },
  {
    id: "coach-4",
    name: "Arjun Mehta",
    sport: "Tennis",
    city: "Delhi",
    neighborhood: "Vasant Kunj",
    facility: "Vasant Kunj Sports Complex",
    rating: 4.7,
    reviewCount: 52,
    experienceYears: 10,
    pricePerSession: 800,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=13",
    bannerUrl: "https://picsum.photos/seed/coach-4-tennis/600/300",
    bio: "Arjun coaches players of all ages with a focus on consistent groundstrokes and match strategy, drawing on a decade of experience training juniors for district and state-level tournaments.",
    skills: ["Groundstrokes", "Serve & Volley", "Match Strategy", "Junior Development"],
    experiences: [
      {
        id: "coach-4-exp-1",
        title: "Tennis Coach",
        organization: "Vasant Kunj Tennis Academy",
        location: "Delhi",
        startDate: "2016-04-01",
        endDate: null,
        description: "Trains junior and adult players, including a competitive junior squad.",
      },
      {
        id: "coach-4-exp-2",
        title: "Junior Development Coach",
        organization: "Delhi Lawn Tennis Association",
        location: "Delhi",
        startDate: "2013-01-01",
        endDate: "2016-03-01",
        description: null,
      },
    ],
    certifications: [
      {
        id: "coach-4-cert-1",
        title: "AITA Certified Coach",
        issuer: "All India Tennis Association",
        issueYear: 2015,
        credentialUrl: null,
      },
    ],
    achievements: [
      {
        id: "coach-4-ach-1",
        title: "Coached 5 players to district-level titles",
        year: 2020,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-4", "tennis"),
  },
  {
    id: "coach-5",
    name: "Meera Reddy",
    sport: "Roller Skating",
    city: "Hyderabad",
    neighborhood: "Banjara Hills",
    facility: "Banjara Hills Sports Complex",
    rating: 4.9,
    reviewCount: 43,
    experienceYears: 6,
    pricePerSession: 600,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=32",
    bannerUrl: "https://picsum.photos/seed/coach-5-roller-skating/600/300",
    bio: "Meera teaches roller skating from first-time balance and braking through to speed and freestyle technique, with a particular focus on building confidence in young beginners.",
    skills: ["Balance Training", "Speed Skating", "Freestyle Technique", "Beginner Coaching"],
    experiences: [
      {
        id: "coach-5-exp-1",
        title: "Skating Coach",
        organization: "Banjara Hills Skating Club",
        location: "Hyderabad",
        startDate: "2019-08-01",
        endDate: null,
        description: "Runs weekend beginner-to-intermediate skating programs.",
      },
    ],
    certifications: [],
    achievements: [
      {
        id: "coach-5-ach-1",
        title: "Trained 2 skaters for a state-level exhibition event",
        year: 2023,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-5", "roller-skating"),
  },
  {
    id: "coach-6",
    name: "Sanjay Patel",
    sport: "Basketball",
    city: "Pune",
    neighborhood: "Koregaon Park",
    facility: "Koregaon Park Sports Complex",
    rating: 4.6,
    reviewCount: 39,
    experienceYears: 9,
    pricePerSession: 700,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=51",
    bannerUrl: "https://picsum.photos/seed/coach-6-basketball/600/300",
    bio: "Sanjay coaches basketball fundamentals and team play, working with school-age players and adult recreational groups looking to improve their shooting and court awareness.",
    skills: ["Shooting Form", "Team Defense", "Ball Handling", "Game Strategy"],
    experiences: [
      {
        id: "coach-6-exp-1",
        title: "Basketball Coach",
        organization: "Koregaon Park Sports Complex",
        location: "Pune",
        startDate: "2017-02-01",
        endDate: null,
        description: "Coaches school-age and adult recreational teams.",
      },
    ],
    certifications: [
      {
        id: "coach-6-cert-1",
        title: "Basketball Federation of India Coaching Course",
        issuer: "Basketball Federation of India",
        issueYear: 2016,
        credentialUrl: null,
      },
    ],
    achievements: [],
    mediaItems: mediaFor("coach-6", "basketball"),
  },
  {
    id: "coach-7",
    name: "Farhan Ali",
    sport: "Billiards",
    city: "Kolkata",
    neighborhood: "Salt Lake",
    facility: "Salt Lake Sports Complex",
    rating: 4.5,
    reviewCount: 31,
    experienceYears: 5,
    pricePerSession: 500,
    verified: false,
    avatarUrl: "https://i.pravatar.cc/200?img=53",
    bannerUrl: "https://picsum.photos/seed/coach-7-billiards/600/300",
    bio: "Farhan teaches cue sports fundamentals — stance, cueing, and positional play — to beginners and casual players looking to get more consistent at the table.",
    skills: ["Cueing Technique", "Positional Play", "Break Building"],
    experiences: [
      {
        id: "coach-7-exp-1",
        title: "Billiards Coach",
        organization: "Salt Lake Sports Complex",
        location: "Kolkata",
        startDate: "2021-05-01",
        endDate: null,
        description: null,
      },
    ],
    certifications: [],
    achievements: [],
    mediaItems: mediaFor("coach-7", "billiards"),
  },
  {
    id: "coach-8",
    name: "Divya Nair",
    sport: "Pickleball",
    city: "Ahmedabad",
    neighborhood: "Satellite",
    facility: "Satellite Sports Complex",
    rating: 4.7,
    reviewCount: 28,
    experienceYears: 4,
    pricePerSession: 450,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=29",
    bannerUrl: "https://picsum.photos/seed/coach-8-pickleball/600/300",
    bio: "Divya is one of the early pickleball coaches in Ahmedabad, teaching everything from the basic rules and scoring to dinking strategy for players moving into competitive play.",
    skills: ["Dinking Strategy", "Serve Rules", "Doubles Positioning"],
    experiences: [
      {
        id: "coach-8-exp-1",
        title: "Pickleball Coach",
        organization: "Satellite Sports Complex",
        location: "Ahmedabad",
        startDate: "2022-01-01",
        endDate: null,
        description: "Runs beginner clinics and weekly drop-in sessions.",
      },
    ],
    certifications: [
      {
        id: "coach-8-cert-1",
        title: "Pickleball Coaching Fundamentals",
        issuer: "All India Pickleball Association",
        issueYear: 2022,
        credentialUrl: null,
      },
    ],
    achievements: [],
    mediaItems: mediaFor("coach-8", "pickleball"),
  },
  {
    id: "coach-9",
    name: "Vikram Nair",
    sport: "Basketball",
    city: "Mumbai",
    neighborhood: "Andheri",
    facility: "Andheri Sports Complex",
    rating: 4.6,
    reviewCount: 45,
    experienceYears: 11,
    pricePerSession: 850,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=15",
    bannerUrl: "https://picsum.photos/seed/coach-9-basketball/600/300",
    bio: "Vikram has spent over a decade coaching basketball at the school and club level, with a focus on developing well-rounded players who can shoot, defend, and read the game.",
    skills: ["Shooting Form", "Man-to-Man Defense", "Fast Break Offense", "Youth Coaching"],
    experiences: [
      {
        id: "coach-9-exp-1",
        title: "Basketball Coach",
        organization: "Andheri Sports Complex",
        location: "Mumbai",
        startDate: "2015-06-01",
        endDate: null,
        description: "Coaches youth and adult teams, including a competitive under-18 squad.",
      },
      {
        id: "coach-9-exp-2",
        title: "School Basketball Coach",
        organization: "St. Xavier's High School",
        location: "Mumbai",
        startDate: "2012-01-01",
        endDate: "2015-05-01",
        description: null,
      },
    ],
    certifications: [
      {
        id: "coach-9-cert-1",
        title: "Basketball Federation of India Level 2",
        issuer: "Basketball Federation of India",
        issueYear: 2014,
        credentialUrl: null,
      },
    ],
    achievements: [
      {
        id: "coach-9-ach-1",
        title: "Led under-18 squad to inter-school championship win",
        year: 2019,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-9", "basketball"),
  },
  {
    id: "coach-10",
    name: "Karan Malhotra",
    sport: "Swimming",
    city: "Chennai",
    neighborhood: "T. Nagar",
    facility: "T. Nagar Sports Complex",
    rating: 4.8,
    reviewCount: 36,
    experienceYears: 8,
    pricePerSession: 700,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=8",
    bannerUrl: "https://picsum.photos/seed/coach-10-swimming/600/300",
    bio: "Karan coaches competitive swimmers, focusing on stroke efficiency, turns, and race pacing, alongside beginner-friendly water confidence sessions for younger swimmers.",
    skills: ["Stroke Efficiency", "Race Pacing", "Turns & Starts", "Water Confidence"],
    experiences: [
      {
        id: "coach-10-exp-1",
        title: "Swim Coach",
        organization: "T. Nagar Aquatic Center",
        location: "Chennai",
        startDate: "2018-03-01",
        endDate: null,
        description: "Coaches a competitive swim squad alongside beginner programs.",
      },
    ],
    certifications: [
      {
        id: "coach-10-cert-1",
        title: "Swimming Coach Certification",
        issuer: "Swimming Federation of India",
        issueYear: 2017,
        credentialUrl: null,
      },
    ],
    achievements: [
      {
        id: "coach-10-ach-1",
        title: "Coached a swimmer to a state-level qualifying time",
        year: 2022,
        description: null,
      },
    ],
    mediaItems: mediaFor("coach-10", "swimming"),
  },
  {
    id: "coach-11",
    name: "Neha Kapoor",
    sport: "Tennis",
    city: "Bangalore",
    neighborhood: "Indiranagar",
    facility: "Indiranagar Sports Complex",
    rating: 4.7,
    reviewCount: 41,
    experienceYears: 6,
    pricePerSession: 600,
    verified: true,
    avatarUrl: "https://i.pravatar.cc/200?img=65",
    bannerUrl: "https://picsum.photos/seed/coach-11-tennis/600/300",
    bio: "Neha works with junior players building their first solid strokes as well as adults returning to the sport, with an emphasis on clean technique over quick results.",
    skills: ["Groundstrokes", "Return of Serve", "Footwork", "Adult Beginners"],
    experiences: [
      {
        id: "coach-11-exp-1",
        title: "Tennis Coach",
        organization: "Indiranagar Tennis Club",
        location: "Bangalore",
        startDate: "2020-07-01",
        endDate: null,
        description: "Coaches junior and adult beginner-to-intermediate players.",
      },
    ],
    certifications: [
      {
        id: "coach-11-cert-1",
        title: "AITA Certified Coach",
        issuer: "All India Tennis Association",
        issueYear: 2019,
        credentialUrl: null,
      },
    ],
    achievements: [],
    mediaItems: mediaFor("coach-11", "tennis"),
  },
  {
    id: "coach-12",
    name: "Rohan Desai",
    sport: "Table Tennis",
    city: "Pune",
    neighborhood: "Viman Nagar",
    facility: "Viman Nagar Sports Complex",
    rating: 4.9,
    reviewCount: 22,
    experienceYears: 5,
    pricePerSession: 550,
    verified: false,
    avatarUrl: "https://i.pravatar.cc/200?img=36",
    bannerUrl: "https://picsum.photos/seed/coach-12-table-tennis/600/300",
    bio: "Rohan coaches table tennis players of all levels, with sessions built around consistent rallying, spin control, and building match confidence.",
    skills: ["Spin Control", "Rally Consistency", "Match Play"],
    experiences: [
      {
        id: "coach-12-exp-1",
        title: "Table Tennis Coach",
        organization: "Viman Nagar Sports Complex",
        location: "Pune",
        startDate: "2021-09-01",
        endDate: null,
        description: null,
      },
    ],
    certifications: [],
    achievements: [],
    mediaItems: mediaFor("coach-12", "table-tennis"),
  },
];

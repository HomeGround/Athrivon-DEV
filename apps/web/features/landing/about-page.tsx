import {
  ArrowLeft,
  Award,
  Building2,
  Check,
  Compass,
  Eye,
  Heart,
  MapPin,
  Target,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 text-base text-muted-foreground md:text-lg">
      {children}
    </div>
  );
}

function Panel({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8 md:p-10">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1944F1]/10">
          <Icon className="size-5 text-[#1944F1]" />
        </div>
        <h2 className="font-heading text-2xl font-bold tracking-wide text-foreground sm:text-3xl">
          {title}
        </h2>
      </div>
      <div className="mt-6 space-y-4 text-base text-muted-foreground md:text-lg">{children}</div>
    </section>
  );
}

function SubHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="font-heading pt-2 text-xl font-bold tracking-wide text-foreground sm:text-2xl">
      {children}
    </h3>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <span className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#1944F1]/10">
            <Check className="size-2.5 text-[#1944F1]" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function LineStack({ lines }: { lines: string[] }) {
  return (
    <ul className="space-y-2.5 rounded-2xl bg-muted/50 p-5 sm:p-6">
      {lines.map((line) => (
        <li key={line} className="flex items-start gap-2.5">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#1944F1]" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

function Pullquote({ children }: { children: ReactNode }) {
  return (
    <p className="text-balance text-center font-heading text-xl font-bold tracking-wide text-[#1944F1] sm:text-2xl">
      {children}
    </p>
  );
}

export function AboutPage() {
  return (
    <div className="w-full pb-24 pt-28 md:pt-40">
      <div className="mx-auto w-full max-w-5xl px-4">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>

        {/* Hero */}
        <header className="relative overflow-hidden rounded-3xl bg-card px-6 py-10 text-center ring-1 ring-foreground/10 sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_220px_at_50%_0%,rgba(25,68,241,0.14),transparent)]" />
          <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#1944F1]">
              About Athrivon
            </p>
            <h1 className="text-balance font-heading text-4xl font-bold leading-tight tracking-wide text-foreground sm:text-5xl md:text-6xl">
              From First Steps to Professional Dreams.
            </h1>
            <p className="text-balance text-lg text-muted-foreground md:text-xl">
              A Complete Sports Journey, Closer to Home.
            </p>
          </div>
        </header>

        <div className="mt-14 space-y-14">
          <Prose>
            <p>
              At Athrivon, we believe that sports should be a part of every child&apos;s
              life: not just for those who aspire to become professional athletes, but
              also for those who simply want to learn, play, stay active, build
              confidence, and enjoy the experience of being part of a sporting
              community.
            </p>
            <p>
              Yet, despite the growing availability of sports infrastructure, access to
              structured and consistent sports development remains a challenge.
            </p>
            <p>
              Gated communities, residential complexes, schools, standalone courts, and
              local sports facilities already provide spaces where children can play.
              What is often missing is the structured curriculum, quality coaching, and
              long-term development pathway that turns these spaces into meaningful
              sporting environments.
            </p>
            <p>
              Families are therefore often required to travel long distances to
              traditional academies. The commute adds time, cost, and logistical
              challenges, reducing the quality time children have for family, academics,
              friends, and simply being children.
            </p>
            <p className="font-semibold text-foreground">Athrivon was created to change that.</p>
            <p>
              We connect athletes with qualified freelance sports coaches, bring
              structured academy-level training to convenient neighbourhood venues, and
              create a complete sports journey that can evolve with every athlete&apos;s
              ambitions.
            </p>
          </Prose>

          <Panel icon={MapPin} title="The Academy, Closer to Home">
            <p>
              We believe quality sports training shouldn&apos;t always require a long
              commute. Athrivon enables athletes to train at convenient locations such
              as gated communities, residential courts, schools, standalone sports
              facilities, and other nearby venues.
            </p>
            <p>Our platform combines:</p>
            <p className="text-lg font-semibold text-foreground md:text-xl">
              Athletes + Coaches + Existing Infrastructure + Structured Curriculum
            </p>
            <p>
              The result is a more accessible and flexible way to learn and develop in
              sport.
            </p>
            <Pullquote>Less travel. More training. More time for life.</Pullquote>
            <p>
              But convenience doesn&apos;t mean compromising on quality. Athrivon
              focuses on structured, progressive training designed to provide athletes
              with an organised development journey rather than disconnected coaching
              sessions.
            </p>
          </Panel>

          <Panel icon={Compass} title="A Complete Sports Journey">
            <p>
              Every athlete starts somewhere. For some, it begins with a child picking
              up a racket, kicking a ball, stepping onto a court, or simply discovering
              the joy of a new sport. For others, that first experience can eventually
              become a serious ambition to compete and pursue sport professionally.
              Athrivon is designed to support both journeys.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <TrendingUp className="size-4 text-muted-foreground" />
              </div>
              <SubHeading>From Novice to Professional</SubHeading>
            </div>
            <p>
              Our vision is to create a pathway where athletes can progressively
              develop from beginner → developing athlete → competitive player →
              advanced athlete → aspiring professional. As athletes progress, Athrivon
              aims to support not only their training but the wider requirements of
              their sporting journey.
            </p>
            <p>This includes:</p>
            <CheckList
              items={[
                "Structured and progressive coaching programs",
                "Skill and performance development",
                "Competition and tournament support",
                "Transportation assistance for tournaments and sporting events",
                "Motivational and performance-oriented support",
                "Nutritional guidance and support for aspiring athletes",
                "Exposure to higher levels of competition",
                "Guidance as athletes move towards professional pathways",
              ]}
            />
            <p>
              Because becoming an athlete isn&apos;t only about what happens during a
              coaching session. It is a journey that requires training, discipline,
              nutrition, motivation, competition, guidance, and the right support
              system. Athrivon aims to bring these elements together.
            </p>
          </Panel>

          <Panel icon={Heart} title="Sport Isn't Only About Going Pro">
            <p>
              While we want to help ambitious athletes reach their highest potential,
              not every child needs to become a professional athlete, and that&apos;s
              perfectly okay. We equally believe in the value of sport for children who
              simply want to learn, play, stay active, and enjoy the game. A child
              doesn&apos;t have to dream of representing their country to benefit from
              learning a sport properly.
            </p>
            <p>Structured sports education can help children develop:</p>
            <CheckList
              items={[
                "Discipline",
                "Confidence",
                "Teamwork",
                "Communication",
                "Resilience",
                "Physical fitness",
                "Focus",
                "Sportsmanship",
                "Respect for others",
              ]}
            />
            <p>
              More importantly, it can help children discover the joy of belonging to a
              sporting community.
            </p>
          </Panel>

          <Panel icon={Users} title="Building a Sports Culture">
            <p>
              We believe that when sports become accessible within neighbourhoods,
              something bigger happens.
            </p>
            <LineStack
              lines={[
                "Children begin playing together.",
                "Parents begin connecting with other families.",
                "Coaches become part of the community.",
                "Courts become gathering places.",
                "Friendships develop through shared experiences.",
                "Competition teaches children how to win with humility and lose with resilience.",
              ]}
            />
            <p>
              Over time, these experiences can create meaningful relationships and
              stronger communities built around sport. That is why Athrivon isn&apos;t
              simply trying to increase the number of coaching sessions. We want to
              help build a culture where sport becomes a natural and meaningful part of
              everyday life.
            </p>
          </Panel>

          <Panel icon={Award} title="Empowering Coaches">
            <p>
              Great coaches are at the heart of athlete development. Athrivon creates
              an ecosystem where freelance sports coaches can build their coaching
              careers while reaching athletes in locations that are convenient for both
              sides.
            </p>
            <p>Coaches can have greater flexibility around:</p>
            <CheckList
              items={[
                "Where they coach",
                "When they coach",
                "Which athletes they work with",
                "How they build their coaching practice",
                "Delivering structured development programs",
              ]}
            />
            <p>
              This creates opportunities for talented coaches to become an integral
              part of the sporting communities around them.
            </p>
          </Panel>

          <Panel icon={Building2} title="Making Existing Infrastructure Matter">
            <p>Across cities, enormous amounts of sports infrastructure already exist.</p>
            <LineStack
              lines={[
                "Courts sit within residential communities.",
                "Schools have playing fields.",
                "Standalone facilities operate within neighbourhoods.",
              ]}
            />
            <p>
              Yet these spaces often remain underutilised or lack consistent,
              structured coaching. Athrivon aims to unlock the potential of this
              existing infrastructure by connecting it with the people who matter most:
            </p>
            <CheckList
              items={[
                "The athletes who want to learn.",
                "The coaches who want to teach.",
                "And the communities that want to play.",
              ]}
            />
          </Panel>

          <Panel icon={Eye} title="Our Vision">
            <p>
              To make quality sports development accessible, flexible, and closer to
              every athlete. We envision a future where:
            </p>
            <CheckList
              items={[
                "A beginner can discover a sport close to home.",
                "A recreational player can learn it properly and enjoy it.",
                "A developing athlete can follow a structured pathway.",
                "An aspiring professional can access the support needed to pursue their ambitions.",
                "A coach can build a meaningful and sustainable career.",
                "And communities can come together through sport.",
              ]}
            />
          </Panel>

          <Panel icon={Target} title="Our Mission">
            <p>
              To build an accessible sports ecosystem that supports every athlete, from
              their first experience with a sport to their highest aspirations, while
              bringing quality coaching, structured development, and sporting
              opportunities closer to where people live.
            </p>
            <p>
              Because we believe sport is more than competition. It is about learning,
              growing, connecting, and becoming part of something bigger.
            </p>
          </Panel>

          <div className="relative overflow-hidden rounded-3xl bg-card px-6 py-14 text-center ring-1 ring-foreground/10 sm:px-10 sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_220px_at_50%_0%,rgba(25,68,241,0.14),transparent)]" />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-2.5">
              <p className="font-heading text-3xl font-bold tracking-wide text-foreground sm:text-4xl">
                Athrivon
              </p>
              <p className="text-lg font-semibold text-[#1944F1] md:text-xl">
                Discover. Develop. Compete. Belong.
              </p>
              <p className="text-balance text-base text-muted-foreground md:text-lg">
                Your sport. Your journey. Your community.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

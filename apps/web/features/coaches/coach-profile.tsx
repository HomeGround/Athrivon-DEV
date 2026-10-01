"use client";

import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  CalendarCheck,
  ExternalLink,
  IndianRupee,
  MapPin,
  PlayCircle,
  Star,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/features/dashboard/section-card";
import { cn, getInitials } from "@/lib/utils";
import { fetchCoachById } from "@/lib/api/coaches";
import type {
  CoachAchievement,
  CoachCertification,
  CoachExperience,
  CoachMediaItem,
  PublicCoachDetail,
  PublicCoachTestimonial,
} from "@/lib/api/types";
import { badgeStyle } from "./coach-badge";

function formatMonth(date: string) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatRelativeDate(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days < 1) return "Today";
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

function NotFoundState() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-28 text-center xl:max-w-[1320px]">
      <p className="text-lg font-semibold text-foreground">Coach not found</p>
      <p className="mt-1 text-sm text-muted-foreground">
        This coach may no longer be listed.
      </p>
      <Link
        href="/coaches"
        className={buttonVariants({ variant: "outline", className: "mt-6 gap-2" })}
      >
        <ArrowLeft className="size-4" />
        Back to coaches
      </Link>
    </div>
  );
}

export function CoachProfile() {
  const searchParams = useSearchParams();
  const coachId = searchParams.get("coachId");

  const [coach, setCoach] = useState<PublicCoachDetail | null | undefined>(undefined);

  useEffect(() => {
    if (!coachId) return;

    let cancelled = false;

    fetchCoachById(coachId)
      .then((result) => {
        if (!cancelled) setCoach(result);
      })
      .catch(() => {
        if (!cancelled) setCoach(null);
      });

    return () => {
      cancelled = true;
    };
  }, [coachId]);

  if (!coachId) {
    return <NotFoundState />;
  }

  if (coach === undefined) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-28 text-center xl:max-w-[1320px]">
        <p className="text-sm text-muted-foreground">Loading coach…</p>
      </div>
    );
  }

  if (coach === null) {
    return <NotFoundState />;
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 pb-20 pt-28">
      <Link
        href="/coaches"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to coaches
      </Link>

      <div className="animate-fade-in-up overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
        <div className="relative h-40 sm:h-52">
          {coach.bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coach.bannerUrl}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-black/10" />
          <div
            className={cn(
              "absolute right-4 top-4 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm",
              badgeStyle
            )}
          >
            {coach.sport}
          </div>
          <Avatar className="absolute -bottom-10 left-6 size-24 border-4 border-card shadow-md">
            <AvatarImage src={coach.avatarUrl ?? undefined} alt={coach.name} />
            <AvatarFallback className="text-2xl">{getInitials(coach.name)}</AvatarFallback>
          </Avatar>
        </div>

        <div className="space-y-6 px-6 pb-8 pt-14">
          <div>
            <p className="flex items-center gap-1.5 font-heading text-2xl font-bold tracking-wide text-foreground sm:text-3xl">
              {coach.name}
              {coach.isVerified && (
                <span className="inline-flex items-center justify-center rounded-full bg-sky-400/20 p-1">
                  <BadgeCheck className="size-4 text-sky-400" />
                </span>
              )}
            </p>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-4" />
              {[coach.neighborhood, coach.city].filter(Boolean).join(", ") || "Location not set"}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-2xl bg-muted/40 p-4 text-center sm:gap-6 sm:p-5">
            <div>
              <p className="flex items-center justify-center gap-1 font-heading text-lg font-bold text-foreground sm:text-xl">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                {coach.rating.toFixed(1)}
              </p>
              <p className="text-xs text-muted-foreground">{coach.reviewCount} reviews</p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1 font-heading text-lg font-bold text-foreground sm:text-xl">
                <Award className="size-4" />
                {coach.experienceYears}
              </p>
              <p className="text-xs text-muted-foreground">years experience</p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-0.5 font-heading text-lg font-bold text-foreground sm:text-xl">
                <IndianRupee className="size-4" />
                {coach.pricePerSession}
              </p>
              <p className="text-xs text-muted-foreground">per session</p>
            </div>
          </div>

          <Link
            href="/download"
            className={buttonVariants({ className: "w-full justify-center gap-2 rounded-xl" })}
          >
            <CalendarCheck className="size-4" />
            Check Availability
          </Link>
        </div>
      </div>

      <PublicAboutSection bio={coach.bio} />
      <PublicSkillsSection skills={coach.skills} />
      <PublicExperienceSection experiences={coach.experiences} />
      <PublicCertificationsSection certifications={coach.certifications} />
      <PublicAchievementsSection achievements={coach.achievements} />
      <PublicMediaGallerySection mediaItems={coach.mediaItems} />
      <PublicTestimonialsSection testimonials={coach.testimonials} />
    </div>
  );
}

function EmptyRow({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function PublicAboutSection({ bio }: { bio: string | null }) {
  return (
    <SectionCard title="About">
      {bio ? (
        <p className="whitespace-pre-wrap text-sm text-foreground/90">{bio}</p>
      ) : (
        <EmptyRow>No bio added yet.</EmptyRow>
      )}
    </SectionCard>
  );
}

function PublicSkillsSection({ skills }: { skills: string[] }) {
  return (
    <SectionCard title="Skills">
      {skills.length === 0 ? (
        <EmptyRow>No skills listed yet.</EmptyRow>
      ) : (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <Badge key={skill} variant="secondary">
              {skill}
            </Badge>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function PublicExperienceSection({ experiences }: { experiences: CoachExperience[] }) {
  return (
    <SectionCard title="Experience">
      {experiences.length === 0 ? (
        <EmptyRow>No experience listed yet.</EmptyRow>
      ) : (
        <ul className="space-y-5">
          {experiences.map((experience) => (
            <li key={experience.id} className="flex gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Briefcase className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <p className="text-sm font-semibold text-foreground">{experience.title}</p>
                <p className="text-sm text-muted-foreground">
                  {experience.organization}
                  {experience.location ? ` · ${experience.location}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatMonth(experience.startDate)} –{" "}
                  {experience.endDate ? formatMonth(experience.endDate) : "Present"}
                </p>
                {experience.description && (
                  <p className="pt-1 text-sm whitespace-pre-wrap text-foreground/90">
                    {experience.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function PublicCertificationsSection({
  certifications,
}: {
  certifications: CoachCertification[];
}) {
  return (
    <SectionCard title="Certifications">
      {certifications.length === 0 ? (
        <EmptyRow>No certifications listed yet.</EmptyRow>
      ) : (
        <ul className="space-y-4">
          {certifications.map((cert) => (
            <li key={cert.id} className="flex gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Award className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <p className="text-sm font-semibold text-foreground">{cert.title}</p>
                {(cert.issuer || cert.issueYear) && (
                  <p className="text-sm text-muted-foreground">
                    {[cert.issuer, cert.issueYear].filter(Boolean).join(" · ")}
                  </p>
                )}
                {cert.credentialUrl && (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1944F1] hover:underline"
                  >
                    View credential
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function PublicAchievementsSection({ achievements }: { achievements: CoachAchievement[] }) {
  return (
    <SectionCard title="Achievements">
      {achievements.length === 0 ? (
        <EmptyRow>No achievements listed yet.</EmptyRow>
      ) : (
        <ul className="space-y-4">
          {achievements.map((achievement) => (
            <li key={achievement.id} className="flex gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Trophy className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {achievement.title}
                  {achievement.year && (
                    <span className="ml-2 font-normal text-muted-foreground">
                      {achievement.year}
                    </span>
                  )}
                </p>
                {achievement.description && (
                  <p className="text-sm whitespace-pre-wrap text-foreground/90">
                    {achievement.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function PublicMediaGallerySection({ mediaItems }: { mediaItems: CoachMediaItem[] }) {
  return (
    <SectionCard title="Media">
      {mediaItems.length === 0 ? (
        <EmptyRow>No photos or videos yet.</EmptyRow>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {mediaItems.map((item) => (
            <div
              key={item.id}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-muted"
            >
              {item.type === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt={item.caption ?? ""} className="size-full object-cover" />
              ) : (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative block size-full"
                >
                  <video
                    src={`${item.url}#t=0.5`}
                    className="size-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors hover:bg-black/35">
                    <PlayCircle className="size-10 text-white drop-shadow-md" />
                  </div>
                </a>
              )}
              {item.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                  <p className="line-clamp-2 text-xs text-white">{item.caption}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function PublicTestimonialsSection({ testimonials }: { testimonials: PublicCoachTestimonial[] }) {
  return (
    <SectionCard title="Testimonials" subtitle="What athletes are saying">
      {testimonials.length === 0 ? (
        <EmptyRow>No reviews yet.</EmptyRow>
      ) : (
        <ul className="space-y-5">
          {testimonials.map((testimonial) => (
            <li key={testimonial.id} className="flex gap-3">
              <Avatar className="size-9 shrink-0">
                <AvatarFallback>{getInitials(testimonial.name)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{testimonial.name}</p>
                  <span className="flex items-center gap-0.5">
                    {Array.from({ length: testimonial.rating }).map((_, index) => (
                      <Star key={index} className="size-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeDate(testimonial.createdAt)}
                  </span>
                </div>
                {testimonial.comment && (
                  <p className="text-sm whitespace-pre-wrap text-foreground/90">
                    &ldquo;{testimonial.comment}&rdquo;
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

"use client";

import { motion } from "motion/react";
import { ArrowLeft, Award, BadgeCheck, Building2, Home, IndianRupee, MapPin, Search, Star, Trophy } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, getInitials } from "@/lib/utils";
import type { City, CoachSort, Neighborhood, PublicCoachSummary, PublicVenue, Sport } from "@/lib/api/types";
import { fetchCoaches } from "@/lib/api/coaches";
import { badgeStyle } from "./coach-badge";

const sortOptions = [
  "Recommended",
  "Highest rated",
  "Most experienced",
  "Lowest Price",
  "Highest Price",
] as const;
type SortOption = (typeof sortOptions)[number];

const sortValueByOption: Record<SortOption, CoachSort> = {
  Recommended: "recommended",
  "Highest rated": "rating",
  "Most experienced": "experience",
  "Lowest Price": "price_low",
  "Highest Price": "price_high",
};

const ALL_SPORTS = "All Sports";
const ALL_CITIES = "All Cities";
const ALL_NEIGHBORHOODS = "All Neighborhoods";
const ALL_FACILITIES = "Any Facility";

// Debounces the free-text search box so it doesn't fire a request on every
// keystroke — dropdown changes (sport/city/etc.) are discrete events and
// fetch immediately instead.
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);
  return debounced;
}

export function CoachDirectory({
  sportOptions,
  cityOptions,
  neighborhoodOptions,
  venueOptions,
}: {
  sportOptions: Sport[];
  cityOptions: City[];
  neighborhoodOptions: Neighborhood[];
  venueOptions: PublicVenue[];
}) {
  const searchParams = useSearchParams();
  const sportParam = searchParams.get("sport");
  const initialSport =
    sportParam && sportOptions.some((option) => option.name === sportParam) ? sportParam : ALL_SPORTS;
  const cityParam = searchParams.get("city");
  const initialCity =
    cityParam && cityOptions.some((option) => option.name === cityParam) ? cityParam : ALL_CITIES;

  const [query, setQuery] = useState("");
  const [sport, setSport] = useState<string>(initialSport);
  const [city, setCity] = useState<string>(initialCity);
  const [neighborhood, setNeighborhood] = useState<string>(ALL_NEIGHBORHOODS);
  const [facility, setFacility] = useState<string>(ALL_FACILITIES);
  const [sort, setSort] = useState<SortOption>("Recommended");

  // null only until the very first request resolves — a later filter change
  // just replaces this in place rather than clearing it back to a loading
  // state, so the grid never flashes empty between requests.
  const [coaches, setCoaches] = useState<PublicCoachSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebouncedValue(query, 300);

  // Each filter unlocks the next: neighborhood needs a sport + city first
  // (its option list is scoped to the selected city), and facility needs a
  // neighborhood on top of that.
  const selectedCity = cityOptions.find((option) => option.name === city);
  const neighborhoodEnabled = sport !== ALL_SPORTS && city !== ALL_CITIES;
  const scopedNeighborhoods = neighborhoodEnabled && selectedCity
    ? neighborhoodOptions.filter((option) => option.cityId === selectedCity.id)
    : [];
  const facilityEnabled = neighborhoodEnabled && neighborhood !== ALL_NEIGHBORHOODS;
  const scopedVenues = facilityEnabled && selectedCity
    ? venueOptions.filter((option) => option.cityId === selectedCity.id)
    : [];

  function handleSportChange(value: string) {
    setSport(value ?? ALL_SPORTS);
    setNeighborhood(ALL_NEIGHBORHOODS);
    setFacility(ALL_FACILITIES);
  }

  function handleCityChange(value: string) {
    setCity(value ?? ALL_CITIES);
    setNeighborhood(ALL_NEIGHBORHOODS);
    setFacility(ALL_FACILITIES);
  }

  function handleNeighborhoodChange(value: string) {
    setNeighborhood(value ?? ALL_NEIGHBORHOODS);
    setFacility(ALL_FACILITIES);
  }

  const sportId = sport !== ALL_SPORTS ? sportOptions.find((o) => o.name === sport)?.id : undefined;
  const cityId = city !== ALL_CITIES ? selectedCity?.id : undefined;
  const neighborhoodId =
    neighborhoodEnabled && neighborhood !== ALL_NEIGHBORHOODS
      ? scopedNeighborhoods.find((o) => o.name === neighborhood)?.id
      : undefined;
  const venueId =
    facilityEnabled && facility !== ALL_FACILITIES
      ? scopedVenues.find((o) => o.name === facility)?.id
      : undefined;

  useEffect(() => {
    const controller = new AbortController();

    fetchCoaches({
      q: debouncedQuery.trim() || undefined,
      sportId,
      cityId,
      neighborhoodId,
      venueId,
      sort: sortValueByOption[sort],
    })
      .then((results) => {
        if (controller.signal.aborted) return;
        setCoaches(results);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Failed to load coaches");
      });

    return () => controller.abort();
  }, [debouncedQuery, sportId, cityId, neighborhoodId, venueId, sort]);

  const loading = coaches === null && error === null;

  const isFiltered =
    query.trim().length > 0 ||
    sport !== ALL_SPORTS ||
    city !== ALL_CITIES ||
    (neighborhoodEnabled && neighborhood !== ALL_NEIGHBORHOODS) ||
    (facilityEnabled && facility !== ALL_FACILITIES);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 pb-20 pt-28 xl:max-w-[1320px]">
      <div className="animate-fade-in-up space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>

        <div className="space-y-2">
          <h1 className="font-heading text-4xl font-bold tracking-wide text-foreground sm:text-5xl">
            Elite Coaches
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Train with the best. Search or filter by sport and city to find your perfect coach.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, sport or city…"
            className="h-12 rounded-2xl pl-11 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={sport} onValueChange={(value) => handleSportChange(value ?? ALL_SPORTS)}>
            <SelectTrigger className="h-9 gap-1.5 rounded-2xl border-foreground/10 bg-foreground/5 px-5 text-sm font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground">
              <Star className="size-4" />
              <SelectValue placeholder={ALL_SPORTS} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SPORTS}>{ALL_SPORTS}</SelectItem>
              {sportOptions.map((option) => (
                <SelectItem key={option.id} value={option.name}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={city} onValueChange={(value) => handleCityChange(value ?? ALL_CITIES)}>
            <SelectTrigger className="h-9 gap-1.5 rounded-2xl border-foreground/10 bg-foreground/5 px-5 text-sm font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground">
              <MapPin className="size-4" />
              <SelectValue placeholder={ALL_CITIES} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CITIES}>{ALL_CITIES}</SelectItem>
              {cityOptions.map((option) => (
                <SelectItem key={option.id} value={option.name}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={neighborhood}
            onValueChange={(value) => handleNeighborhoodChange(value ?? ALL_NEIGHBORHOODS)}
            disabled={!neighborhoodEnabled}
          >
            <SelectTrigger
              className="h-9 gap-1.5 rounded-2xl border-foreground/10 bg-foreground/5 px-5 text-sm font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground"
              title={
                neighborhoodEnabled
                  ? undefined
                  : "Select a sport and a city to filter by neighborhood"
              }
            >
              <Home className="size-4" />
              <SelectValue placeholder={ALL_NEIGHBORHOODS} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_NEIGHBORHOODS}>{ALL_NEIGHBORHOODS}</SelectItem>
              {scopedNeighborhoods.map((option) => (
                <SelectItem key={option.id} value={option.name}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={facility}
            onValueChange={(value) => setFacility(value ?? ALL_FACILITIES)}
            disabled={!facilityEnabled}
          >
            <SelectTrigger
              className="h-9 gap-1.5 rounded-2xl border-foreground/10 bg-foreground/5 px-5 text-sm font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground"
              title={
                facilityEnabled
                  ? undefined
                  : "Select a sport, city, and neighborhood to filter by facility"
              }
            >
              <Building2 className="size-4" />
              <SelectValue placeholder={ALL_FACILITIES} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FACILITIES}>{ALL_FACILITIES}</SelectItem>
              {scopedVenues.map((option) => (
                <SelectItem key={option.id} value={option.name}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(value) => setSort((value as SortOption) ?? "Recommended")}>
            <SelectTrigger className="h-9 gap-1.5 rounded-2xl border-foreground/10 bg-foreground/5 px-5 text-sm font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground">
              <SelectValue placeholder="Recommended" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="animate-fade-in-up space-y-5 [animation-delay:100ms]">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Trophy className="size-4.5" />
          </div>
          <div>
            <h2 className="font-heading text-2xl font-medium text-foreground">
              {isFiltered ? "Matching coaches" : "Top Coaches"}
            </h2>
            <p className="text-base text-muted-foreground">
              {loading
                ? "Loading…"
                : isFiltered
                  ? `${coaches?.length ?? 0} coach${coaches?.length === 1 ? "" : "es"} found`
                  : "The highest-rated coaches on Athrivon. Search above to find more."}
            </p>
          </div>
        </div>

        {error ? (
          <div className="rounded-3xl bg-card px-6 py-16 text-center ring-1 ring-foreground/10">
            <p className="text-sm font-medium text-foreground">Couldn&apos;t load coaches.</p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
          </div>
        ) : !loading && coaches?.length === 0 ? (
          <div className="rounded-3xl bg-card px-6 py-16 text-center ring-1 ring-foreground/10">
            <p className="text-sm font-medium text-foreground">No coaches match your search.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different sport, city, or search term.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(coaches ?? []).map((coach, index) => (
              <CoachCard key={coach.id} coach={coach} rank={index + 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CoachCard({ coach, rank }: { coach: PublicCoachSummary; rank: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="group overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:shadow-primary/10 hover:ring-primary/25"
    >
      <div className="relative flex h-28 items-center justify-center overflow-hidden bg-muted">
        {coach.bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coach.bannerUrl}
            alt=""
            className="absolute inset-0 size-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-black/20" />
        <div className="absolute inset-0 bg-primary/10 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100" />
        <div
          className={cn(
            "absolute left-3 top-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm",
            badgeStyle
          )}
        >
          <Trophy className="size-3" />#{rank}
        </div>
        <div
          className={cn(
            "absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm",
            badgeStyle
          )}
        >
          {coach.sport}
        </div>
        <Avatar className="size-20 border-4 border-card shadow-md">
          <AvatarImage src={coach.avatarUrl ?? undefined} alt={coach.name} />
          <AvatarFallback className="text-xl">{getInitials(coach.name)}</AvatarFallback>
        </Avatar>
      </div>

      <div className="space-y-3 px-5 pb-5 pt-4">
        <div>
          <p className="flex items-center gap-1.5 font-heading text-base font-semibold text-foreground">
            {coach.name}
            {coach.isVerified && (
              <span className="inline-flex items-center justify-center rounded-full bg-sky-400/20 p-0.5">
                <BadgeCheck className="size-3.5 text-sky-400" />
              </span>
            )}
          </p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5" />
            {coach.city ?? "Location not set"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 font-semibold text-foreground">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {coach.rating.toFixed(1)}
            <span className="font-normal text-muted-foreground">({coach.reviewCount})</span>
          </span>
          <span aria-hidden>·</span>
          <span className="flex items-center gap-1">
            <Award className="size-3.5" />
            {coach.experienceYears} yrs
          </span>
          <span aria-hidden>·</span>
          <span className="flex items-center gap-0.5 font-semibold text-foreground">
            <IndianRupee className="size-3.5" />
            {coach.pricePerSession}
            <span className="font-normal text-muted-foreground">/session</span>
          </span>
        </div>

        <Link
          href={`/coach-profile?coachId=${coach.id}`}
          className={buttonVariants({ className: "w-full justify-center gap-2 rounded-xl" })}
        >
          <Search className="size-4" />
          Know Your Coach
        </Link>
      </div>
    </motion.div>
  );
}

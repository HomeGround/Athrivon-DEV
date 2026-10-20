import { ArrowLeft, Check, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";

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

export interface WhyUsDetailSection {
  icon: LucideIcon;
  title: string;
  body: ReactNode;
  checklist?: string[];
}

export function WhyUsDetailPage({
  eyebrow,
  title,
  subtitle,
  intro,
  sections,
  extra,
  ctaHeading,
  ctaHref,
  ctaLabel,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  intro: ReactNode;
  sections: WhyUsDetailSection[];
  /** Extra content rendered after the section panels and before the closing CTA — e.g. a page-specific section that doesn't fit the icon/title/body panel shape. */
  extra?: ReactNode;
  ctaHeading: string;
  ctaHref: string;
  ctaLabel: string;
}) {
  return (
    <div className="w-full pb-24 pt-28 md:pt-40">
      <div className="mx-auto w-full max-w-5xl px-4">
        <Link
          href="/#why-us"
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
              {eyebrow}
            </p>
            <h1 className="text-balance font-heading text-4xl font-bold leading-tight tracking-wide text-foreground sm:text-5xl md:text-6xl">
              {title}
            </h1>
            <p className="text-balance text-lg text-muted-foreground md:text-xl">
              {subtitle}
            </p>
          </div>
        </header>

        <div className="mt-14 space-y-14">
          <Prose>{intro}</Prose>

          {sections.map((section) => (
            <Panel key={section.title} icon={section.icon} title={section.title}>
              {section.body}
              {section.checklist && <CheckList items={section.checklist} />}
            </Panel>
          ))}

          {extra}

          <div className="relative overflow-hidden rounded-3xl bg-card px-6 py-14 text-center ring-1 ring-foreground/10 sm:px-10 sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_220px_at_50%_0%,rgba(25,68,241,0.14),transparent)]" />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
              <p className="text-balance font-heading text-2xl font-bold tracking-wide text-foreground sm:text-3xl">
                {ctaHeading}
              </p>
              <Link href={ctaHref} className={buttonVariants({ className: "px-8" })}>
                {ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

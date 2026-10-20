import Image from "next/image";

export function CoachOnboardingSteps() {
  return (
    <section className="overflow-hidden rounded-3xl ring-1 ring-foreground/10">
      <Image
        src="/images/coach-onboarding-steps.png"
        alt="How it works: Get started in 3 simple steps — Coach Registration, Complete Your Profile, Our Team Will Reach Out to You"
        width={1024}
        height={1536}
        priority
        className="h-auto w-full"
      />
    </section>
  );
}

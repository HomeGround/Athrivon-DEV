"use client";

import { motion } from "motion/react";
import { WordsPullUp } from "@/components/ui/word-pull-up";

/* ---------------- Hero ---------------- */
const Hero = () => {
  return (
    <section className="h-screen w-full">
      <div className="relative h-full w-full">

        {/* Background video */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          src="/videos/hero-video.mp4"
        />

        {/* Noise overlay */}
        <div className="noise-overlay pointer-events-none absolute inset-0 opacity-[0.7] mix-blend-overlay" />

        {/* Gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />

        {/* Hero content */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-2 sm:px-6 md:px-10">
          <div className="grid grid-cols-12 items-end gap-4">

            <div className="col-span-12 lg:col-span-8">
              <h1
                className="font-heading font-medium leading-[0.85] tracking-[-0.01em] text-[22vw] sm:text-[20vw] md:text-[19vw] lg:text-[17vw] xl:text-[16vw] 2xl:text-[17vw]"
                style={{ color: "#E1E0CC" }}
              >
                <WordsPullUp text="Athrivon" />
              </h1>
            </div>

            <div className="col-span-12 flex flex-col gap-5 pb-6 lg:col-span-4 lg:pb-10">

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="font-heading text-[24px] font-semibold uppercase leading-tight tracking-wide sm:text-[26px] md:text-[28px] lg:text-[32px]"
                style={{ color: "#E1E0CC" }}
              >
                <p>Your Complete</p>
                <p>Sports Journey</p>
              </motion.div>

              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="text-[20px] text-primary/70 sm:text-[22px] md:text-[24px]"
                style={{ lineHeight: 1.3 }}
              >
                Step into a high-performance ecosystem. Discover elite facilities, train with top coaches, and unlock your true potential.
              </motion.p>

            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export { Hero };

"use client";

import { ArrowLeft, BellRing, Check } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CanvasRevealEffect } from "./canvas-reveal-effect";

interface AppDownloadPageProps {
  className?: string;
}

export const AppDownloadPage = ({ className }: AppDownloadPageProps) => {
  const router = useRouter();
  const [notifyMe, setNotifyMe] = useState(false);

  return (
    <div className={cn("flex w-[100%] flex-col min-h-screen bg-black relative", className)}>
      <div className="absolute inset-0 z-0">
        <CanvasRevealEffect
          animationSpeed={3}
          containerClassName="bg-black"
          colors={[
            [255, 255, 255],
            [255, 255, 255],
          ]}
          dotSize={6}
        />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(0,0,0,1)_0%,_transparent_100%)]" />
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-black to-transparent" />
      </div>

      {/* Content Layer */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pt-28 pb-20 text-center">
        <div className="relative w-full max-w-md">
          <motion.button
            type="button"
            onClick={() => router.back()}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute bottom-full left-0 mb-6 inline-flex items-center gap-1.5 text-sm text-white/60 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Back
          </motion.button>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="w-full space-y-8"
          >
            <div className="mx-auto flex size-24 items-center justify-center rounded-3xl bg-[#f4e9d3]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="Athrivon" className="size-20" />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/70">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#1944F1] opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-[#1944F1]" />
              </span>
              Coming soon
            </div>

            <div className="space-y-4">
              <h1 className="text-[2.5rem] font-bold leading-[1.1] tracking-tight text-white">
                We&apos;re Getting Ready to Launch!
              </h1>
              <p className="text-lg font-light leading-relaxed text-white/60">
                The Athrivon app is currently in development. We&apos;re working behind the
                scenes to create an experience that helps you{" "}
                <span className="text-white/90">discover. connect. train. play.</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setNotifyMe(true)}
              disabled={notifyMe}
              className="group relative mx-auto inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-[#1944F1] px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#1944F1]/30 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-[#1944F1]/50 disabled:hover:scale-100"
            >
              {notifyMe ? (
                <Check className="relative z-10 size-4" />
              ) : (
                <BellRing className="relative z-10 size-4" />
              )}
              <span className="relative z-10">
                {notifyMe ? "We'll notify you!" : "Stay Tuned"}
              </span>
              {!notifyMe && (
                <div className="absolute inset-0 -translate-x-[200%] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-[200%]" />
              )}
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

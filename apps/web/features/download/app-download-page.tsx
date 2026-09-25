"use client";

import { ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { AppStoreButton } from "./app-store-button";
import { PlayStoreButton } from "./play-store-button";
import { CanvasRevealEffect } from "./canvas-reveal-effect";

interface AppDownloadPageProps {
  className?: string;
}

export const AppDownloadPage = ({ className }: AppDownloadPageProps) => {
  const router = useRouter();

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

            <div className="space-y-3">
              <h1 className="text-[2.5rem] font-bold leading-[1.1] tracking-tight text-white">
                Download Athrivon Now
              </h1>
              <p className="text-lg font-light text-white/60">
                Book sessions, track your progress, and train with elite coaches.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="#" className="w-full sm:w-auto">
                <AppStoreButton className="w-full sm:w-48" />
              </a>
              <a href="#" className="w-full sm:w-auto">
                <PlayStoreButton className="w-full sm:w-48" />
              </a>
            </div>

            <p className="pt-4 text-sm text-white/40">Available for iOS and Android.</p>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

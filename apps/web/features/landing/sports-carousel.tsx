"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  type PanInfo,
  type MotionValue,
} from "motion/react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface Slide {
  image: string;
  title: string;
  description: string;
  badge: string;
}

const slides: Slide[] = [
  {
    image: "/images/tennis.png",
    title: "Tennis",
    description: "Precision, power, and footwork on every court.",
    badge: "Tennis",
  },
  {
    image: "/images/basketball.png",
    title: "Basketball",
    description: "Fast breaks, sharp shooting, and team chemistry.",
    badge: "Basketball",
  },
  {
    image: "/images/swimming.png",
    title: "Swimming",
    description: "Master every stroke and build championship endurance.",
    badge: "Swimming",
  },
  {
    image: "/images/badminton.png",
    title: "Badminton",
    description: "Lightning reflexes and pinpoint control at the net.",
    badge: "Badminton",
  },
  {
    image: "/images/table-tennis.png",
    title: "Table Tennis",
    description: "Rapid rallies that sharpen focus and reaction time.",
    badge: "Table Tennis",
  },
  {
    image: "/images/pickleball.png",
    title: "Pickleball",
    description: "The fast-growing game built for strategy and fun.",
    badge: "Pickleball",
  },
  {
    image: "/images/billiards.png",
    title: "Billiards",
    description: "Precision cue work and calculated angles.",
    badge: "Billiards",
  },
  {
    image: "/images/roller-skating.png",
    title: "Roller Skating",
    description: "Balance, rhythm, and freedom on wheels.",
    badge: "Roller Skating",
  },
];

// PRE-LAUNCH: tapping a slide no longer navigates to the (hidden) Elite
// Coaches directory pre-filtered by sport — the carousel stays browsable
// (drag/swipe untouched), just non-clickable. Flip to false to restore.
// See PRE_LAUNCH_CHANGES.md.
const PRE_LAUNCH_DISABLE_SPORT_CLICK = true;

// Shared by each Card's own transform and the tap hit-test below, so both
// agree on how far a slide has drifted from the centered position.
function computeOffset(index: number, total: number, p: number) {
  let diff = (index - p) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

interface CarouselConfig {
  distanceDivisor: number;
  velocityDivisor: number;
  sensitivity: number;
  xMultiplier: number;
  yMultiplier: number;
  rotationMultiplier: number;
  scaleReduction: number;
}

const getCarouselConfig = (width: number): CarouselConfig => {
  if (width < 640) {
    return {
      distanceDivisor: 120,
      velocityDivisor: 500,
      sensitivity: 180,
      xMultiplier: 90,
      yMultiplier: 20,
      rotationMultiplier: 8,
      scaleReduction: 0.06,
    };
  }
  if (width < 1024) {
    return {
      distanceDivisor: 160,
      velocityDivisor: 650,
      sensitivity: 220,
      xMultiplier: 130,
      yMultiplier: 30,
      rotationMultiplier: 10,
      scaleReduction: 0.09,
    };
  }
  return {
    distanceDivisor: 200,
    velocityDivisor: 800,
    sensitivity: 250,
    xMultiplier: 170,
    yMultiplier: 40,
    rotationMultiplier: 12,
    scaleReduction: 0.12,
  };
};

const subscribeToWindowResize = (callback: () => void) => {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
};

const getWindowWidthSnapshot = () => window.innerWidth;
const getServerWindowWidthSnapshot = () => 0;

const SportsCarousel = () => {
  const router = useRouter();
  const scrollProgress = useMotionValue(0);
  const startProgress = React.useRef(0);
  const cardRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const pointerDownPoint = React.useRef<{ x: number; y: number } | null>(null);
  const windowWidth = React.useSyncExternalStore(
    subscribeToWindowResize,
    getWindowWidthSnapshot,
    getServerWindowWidthSnapshot,
  );

  const total = slides.length;

  const config = React.useMemo(
    () => getCarouselConfig(windowWidth),
    [windowWidth],
  );

  const handleDragStart = () => {
    startProgress.current = scrollProgress.get();
  };

  // The drag surface sits on top of every card (see below), so a plain
  // onClick on a card never fires — and Framer's own drag gesture never
  // engages onDragStart/onDragEnd at all for a near-zero-movement press, so
  // it can't tell us "that was actually a tap" either. We track raw pointer
  // down/up ourselves instead and hit-test which card was under the point.
  const handlePointerDown = (event: React.PointerEvent) => {
    pointerDownPoint.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    const start = pointerDownPoint.current;
    pointerDownPoint.current = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6) return;

    const progress = scrollProgress.get();
    const hit = cardRefs.current
      .map((el, index) => ({ el, index }))
      .filter(({ el }) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        );
      })
      .sort(
        (a, b) =>
          Math.abs(computeOffset(a.index, total, progress)) -
          Math.abs(computeOffset(b.index, total, progress)),
      )[0];

    if (!hit) return;
    if (PRE_LAUNCH_DISABLE_SPORT_CLICK) return;
    router.push(`/coaches?sport=${encodeURIComponent(slides[hit.index].title)}`);
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const dragDistance = info.offset.x;
    const velocity = info.velocity.x;

    const distanceShift = -dragDistance / config.distanceDivisor;
    const velocityShift = -velocity / config.velocityDivisor;

    let totalShift = Math.round(distanceShift + velocityShift);
    totalShift = Math.max(-3, Math.min(3, totalShift));

    const target = Math.round(startProgress.current) + totalShift;

    animate(scrollProgress, target, {
      type: "spring",
      stiffness: 200,
      damping: 30,
      mass: 1,
    });
  };

  return (
    <div className="flex flex-col items-center justify-center w-full pt-10 bg-background overflow-hidden select-none">
      <div className="relative w-full max-w-7xl h-80 sm:h-112 lg:h-128 flex items-center justify-center">
        {/* Transparent Drag Surface */}
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          onDragStart={handleDragStart}
          onDrag={(_, info) => {
            const delta = -info.delta.x / config.sensitivity;
            scrollProgress.set(scrollProgress.get() + delta);
          }}
          onDragEnd={handleDragEnd}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="absolute inset-0 z-50 cursor-grab active:cursor-grabbing"
        />

        {slides.map((slide, i) => (
          <Card
            key={i}
            slide={slide}
            index={i}
            total={total}
            progress={scrollProgress}
            config={config}
            innerRef={(el) => {
              cardRefs.current[i] = el;
            }}
          />
        ))}
      </div>
    </div>
  );
};

interface CardProps {
  slide: Slide;
  index: number;
  total: number;
  progress: MotionValue<number>;
  config: CarouselConfig;
  innerRef: (el: HTMLDivElement | null) => void;
}

const Card = ({ slide, index, total, progress, config, innerRef }: CardProps) => {
  const offset = useTransform(progress, (p) => computeOffset(index, total, p));

  const x = useTransform(offset, (o) => o * config.xMultiplier);
  const rotate = useTransform(offset, (o) => {
    const absO = Math.abs(o);
    if (absO < 0.05) return 0;
    return o * config.rotationMultiplier;
  });
  const y = useTransform(offset, (o) => {
    const absO = Math.abs(o);
    if (absO < 0.05) return 0;
    return absO * config.yMultiplier;
  });
  const scale = useTransform(
    offset,
    (o) => 1 - Math.abs(o) * config.scaleReduction,
  );
  const opacity = useTransform(
    offset,
    [-total / 2, -total / 2 + 0.5, 0, total / 2 - 0.5, total / 2],
    [0, 1, 1, 1, 0],
  );
  const zIndex = useTransform(offset, (o) =>
    Math.round(100 - Math.abs(o) * 10),
  );

  return (
    <motion.div
      ref={innerRef}
      style={{
        x,
        rotate,
        y,
        scale,
        opacity,
        zIndex,
      }}
      className={cn(
        "absolute rounded-2xl overflow-hidden bg-muted group pointer-events-none",
        "w-44 h-56 sm:w-56 sm:h-80 lg:w-64 lg:h-96",
      )}
    >
      <img
        src={slide.image}
        alt={slide.title}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-700 group-hover:scale-110"
      />

      <motion.div
        style={{
          opacity: useTransform(
            offset,
            [-2, -0.5, 0, 0.5, 2],
            [0.5, 0.2, 0, 0.2, 0.5],
          ),
        }}
        className="absolute inset-0 bg-black pointer-events-none"
      />

      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />

      <Badge className="absolute top-3 right-3 sm:top-5 sm:right-5 lg:top-6 lg:right-6 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-white/95 backdrop-blur-md text-xs font-bold uppercase tracking-widest text-black">
        {slide.badge}
      </Badge>

      <div className="absolute bottom-5 left-3 right-3 sm:bottom-8 sm:left-5 sm:right-5 lg:bottom-10 lg:left-6 lg:right-6 text-white text-center sm:text-left">
        <motion.p
          style={{
            opacity: useTransform(offset, [-0.5, 0, 0.5], [0, 1, 0]),
          }}
          className="text-sm sm:text-lg lg:text-xl font-bold leading-tight mb-0.5 sm:mb-1 drop-shadow-md"
        >
          {slide.title}
        </motion.p>
        <motion.p
          style={{
            opacity: useTransform(offset, [-0.5, 0, 0.5], [0, 1, 0]),
          }}
          className="hidden sm:block text-xs text-white/70 line-clamp-2 italic font-medium"
        >
          {slide.description}
        </motion.p>
      </div>
    </motion.div>
  );
};

export default SportsCarousel;

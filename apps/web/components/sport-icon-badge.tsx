import { Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SPORT_NEON_COLOR,
  SPORT_ICONS,
  SPORT_NEON_COLORS,
} from "@/components/icons/sport-icons";

const WRAPPER_SIZE = {
  sm: "size-9",
  md: "size-10",
} as const;

/** A sport's neon icon in a tinted circular badge — used wherever a specific sport is listed (coach/venue sports sections, facility cards). Falls back to a neutral dumbbell icon for sports without a dedicated glyph. */
export function SportIconBadge({
  slug,
  size = "sm",
  className,
}: {
  slug: string;
  size?: keyof typeof WRAPPER_SIZE;
  className?: string;
}) {
  const Icon = SPORT_ICONS[slug];
  const color = SPORT_NEON_COLORS[slug] ?? DEFAULT_SPORT_NEON_COLOR;

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        WRAPPER_SIZE[size],
        className
      )}
      style={{ backgroundColor: `${color}1f` }}
    >
      {Icon ? (
        <Icon
          className="size-4"
          style={{ color, filter: `drop-shadow(0 0 4px ${color})` }}
        />
      ) : (
        <Dumbbell className="size-4 text-muted-foreground" />
      )}
    </div>
  );
}

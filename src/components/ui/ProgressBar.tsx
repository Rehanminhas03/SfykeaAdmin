import { cn } from "@/lib/utils";
import { COLOR_VARIANT_CLASSES } from "@/lib/constants";
import type { ColorVariant } from "@/types";

interface ProgressBarProps {
  value: number;
  color?: ColorVariant;
  size?: "sm" | "md";
  className?: string;
}

const sizeMap = {
  sm: "h-1.5",
  md: "h-2.5",
};

export default function ProgressBar({
  value,
  color = "blue",
  size = "sm",
  className,
}: ProgressBarProps) {
  const colorClasses = COLOR_VARIANT_CLASSES[color];

  return (
    <div className={cn("w-full bg-slate-100 rounded-full overflow-hidden", sizeMap[size], className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", colorClasses.progressBar)}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
    </div>
  );
}

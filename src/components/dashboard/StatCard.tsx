import { TrendingUp, TrendingDown } from "lucide-react";
import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { iconMap, COLOR_VARIANT_CLASSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { StatCardData } from "@/types";

interface StatCardProps {
  card: StatCardData;
}

const decorBgMap: Record<string, string> = {
  blue: "bg-blue-50",
  emerald: "bg-emerald-50",
  cyan: "bg-cyan-50",
  purple: "bg-purple-50",
};

export default function StatCard({ card }: StatCardProps) {
  const IconComponent = iconMap[card.icon];
  const colorClasses = COLOR_VARIANT_CLASSES[card.color];
  const isUp = card.trend.direction === "up";

  return (
    <Card
      padding="md"
      className={cn(
        "group relative overflow-hidden transition-all",
        colorClasses.hoverBorder
      )}
    >
      {/* Decorative corner */}
      <div
        className={cn(
          "absolute top-0 right-0 w-24 h-24 rounded-bl-full -mr-8 -mt-8 opacity-50 transition-transform group-hover:scale-110",
          decorBgMap[card.color] || "bg-slate-50"
        )}
      />

      {/* Icon + Trend */}
      <div className="flex justify-between items-start mb-3 relative z-10">
        <div
          className={cn(
            "size-10 rounded-xl flex items-center justify-center shadow-sm border",
            colorClasses.iconBg,
            colorClasses.text,
            colorClasses.border
          )}
        >
          {IconComponent && <IconComponent size={22} />}
        </div>
        <span
          className={cn(
            "text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm border",
            isUp
              ? "text-emerald-600 bg-emerald-50 border-emerald-100"
              : "text-red-500 bg-red-50 border-red-100"
          )}
        >
          {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          {card.trend.percentage}
        </span>
      </div>

      {/* Value */}
      <p className="text-slate-500 text-sm font-semibold">{card.label}</p>
      <h3 className="text-3xl font-black text-text-main mt-0.5 tracking-tight">
        {card.value}
      </h3>

      {/* Progress */}
      <div className="mt-4">
        <ProgressBar value={card.progress} color={card.color} />
      </div>
    </Card>
  );
}

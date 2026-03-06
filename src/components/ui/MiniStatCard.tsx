import { cn } from "@/lib/utils";
import { iconMap, COLOR_VARIANT_CLASSES } from "@/lib/constants";
import type { ColorVariant } from "@/types";

interface MiniStatCardProps {
  icon: string;
  color: ColorVariant;
  label: string;
  value: string | number;
}

export default function MiniStatCard({ icon, color, label, value }: MiniStatCardProps) {
  const IconComponent = iconMap[icon];
  const colors = COLOR_VARIANT_CLASSES[color];

  return (
    <div className="bg-white p-5 rounded-2xl border border-border-light shadow-sm flex items-center gap-4">
      <div
        className={cn(
          "size-12 rounded-xl flex items-center justify-center",
          colors.iconBg,
          colors.text
        )}
      >
        {IconComponent && <IconComponent size={22} />}
      </div>
      <div>
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-black text-text-main tracking-tight">{value}</p>
      </div>
    </div>
  );
}

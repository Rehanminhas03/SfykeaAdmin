import Card from "@/components/ui/Card";
import { iconMap, COLOR_VARIANT_CLASSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ActivityEntry } from "@/types";

interface LiveActivityLogProps {
  entries: ActivityEntry[];
}

export default function LiveActivityLog({ entries }: LiveActivityLogProps) {
  return (
    <Card>
      <h4 className="text-lg font-bold text-text-main mb-6">
        Live Activity Log
      </h4>
      <div className="space-y-6 overflow-y-auto max-h-[260px] custom-scrollbar pr-3 pl-1">
        {entries.map((entry, index) => {
          const IconComponent = iconMap[entry.icon];
          const colorClasses = COLOR_VARIANT_CLASSES[entry.color];
          const isLast = index === entries.length - 1;

          return (
            <div key={entry.id} className="flex gap-4 relative group">
              {/* Connector line */}
              {!isLast && (
                <div className="absolute left-[19px] top-10 bottom-[-10px] w-px bg-slate-100" />
              )}

              {/* Icon */}
              <div
                className={cn(
                  "size-10 rounded-full flex items-center justify-center shrink-0 z-10 border shadow-sm ring-4 ring-white",
                  colorClasses.bg,
                  colorClasses.text,
                  colorClasses.border
                )}
              >
                {IconComponent && <IconComponent size={18} />}
              </div>

              {/* Content */}
              <div className="pt-1">
                <p
                  className="text-sm text-slate-600 font-medium"
                  dangerouslySetInnerHTML={{ __html: entry.description }}
                />
                <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-widest flex items-center gap-2">
                  {entry.meta}
                  {entry.location && (
                    <>
                      <span className="size-1 rounded-full bg-slate-300" />
                      {entry.location}
                    </>
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

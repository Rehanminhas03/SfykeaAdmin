import Card from "@/components/ui/Card";
import type { PerformingArea } from "@/types";

interface TopPerformingAreasProps {
  areas: PerformingArea[];
}

export default function TopPerformingAreas({ areas }: TopPerformingAreasProps) {
  return (
    <Card>
      <h4 className="text-lg font-bold text-text-main mb-6">
        Top Performing Areas
      </h4>
      <div className="space-y-6">
        {areas.map((area, index) => {
          // Progressively lighter blue opacity
          const opacityClass =
            index === 0
              ? "bg-primary"
              : index === 1
                ? "bg-primary/70"
                : index === 2
                  ? "bg-primary/50"
                  : "bg-primary/30";

          const hoverClass =
            index === 0
              ? "group-hover:bg-primary-dark"
              : index === 1
                ? "group-hover:bg-primary/80"
                : index === 2
                  ? "group-hover:bg-primary/60"
                  : "group-hover:bg-primary/40";

          return (
            <div key={area.id} className="group">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-slate-600">{area.name}</span>
                <span className="text-text-main font-bold">{area.revenue}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-colors ${opacityClass} ${hoverClass}`}
                  style={{ width: `${area.progress}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

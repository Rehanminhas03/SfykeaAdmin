import Card from "@/components/ui/Card";
import type { BookingStatusData } from "@/types";

interface BookingStatusChartProps {
  data: BookingStatusData;
}

export default function BookingStatusChart({ data }: BookingStatusChartProps) {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const cx = 96;
  const cy = 96;

  // Calculate stroke-dashoffset for each segment (using reduce to avoid mutation)
  const segmentArcs = data.segments.reduce<
    Array<{
      label: string;
      value: number;
      color: string;
      dashArray: number;
      dashOffset: number;
      rotation: number;
    }>
  >((acc, segment) => {
    const prevOffset = acc.reduce(
      (sum, s) => sum + (s.value / 100) * circumference,
      0
    );
    const segmentLength = (segment.value / 100) * circumference;
    const dashOffset = circumference - segmentLength;
    const rotation = (prevOffset / circumference) * 360;
    return [
      ...acc,
      { ...segment, dashArray: circumference, dashOffset, rotation },
    ];
  }, []);

  return (
    <Card className="lg:col-span-4 flex flex-col">
      <h4 className="text-lg font-bold text-text-main mb-1">Booking Status</h4>
      <p className="text-sm text-text-muted font-medium mb-6">
        Daily wash activity breakdown
      </p>

      {/* Donut Chart */}
      <div className="flex-1 flex items-center justify-center relative">
        <svg className="size-48" style={{ transform: "rotate(-90deg)" }}>
          {/* Background circle */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="transparent"
            stroke="#F8FAFC"
            strokeWidth={16}
          />
          {/* Segments */}
          {segmentArcs.map((segment) => (
            <circle
              key={segment.label}
              cx={cx}
              cy={cy}
              r={radius}
              fill="transparent"
              stroke={segment.color}
              strokeWidth={16}
              strokeDasharray={segment.dashArray}
              strokeDashoffset={segment.dashOffset}
              strokeLinecap="round"
              style={{
                transform: `rotate(${segment.rotation}deg)`,
                transformOrigin: `${cx}px ${cy}px`,
              }}
            />
          ))}
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-3xl font-black text-text-main tracking-tight">
            {data.total}
          </span>
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">
            {data.label}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 space-y-4">
        {data.segments.map((segment) => (
          <div key={segment.label} className="flex items-center justify-between group">
            <div className="flex items-center gap-3">
              <div
                className="size-3 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="text-sm font-medium text-slate-600">
                {segment.label}
              </span>
            </div>
            <span className="text-sm font-bold text-text-main">
              {segment.value}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

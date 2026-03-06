"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import type { RevenueChartData } from "@/types";

interface RevenueChartProps {
  data: RevenueChartData;
}

const periods = ["Daily", "Weekly", "Monthly"] as const;

export default function RevenueChart({ data }: RevenueChartProps) {
  const [activePeriod, setActivePeriod] = useState<string>("Daily");

  const points = data.points;
  const maxValue = Math.max(...points.map((p) => p.value));
  const minValue = Math.min(...points.map((p) => p.value));
  const range = maxValue - minValue || 1;

  const width = 800;
  const height = 200;
  const padding = 0;

  // Generate smooth path
  const getX = (i: number) =>
    padding + (i / (points.length - 1)) * (width - 2 * padding);
  const getY = (value: number) =>
    height - padding - ((value - minValue) / range) * (height - 2 * padding - 20) - 10;

  // Build SVG path using quadratic curves for smoothness
  let linePath = `M${getX(0)},${getY(points[0].value)}`;
  for (let i = 1; i < points.length; i++) {
    const cpX = (getX(i - 1) + getX(i)) / 2;
    linePath += ` Q${cpX},${getY(points[i - 1].value)} ${getX(i)},${getY(points[i].value)}`;
  }

  const areaPath = `${linePath} L${getX(points.length - 1)},${height} L${getX(0)},${height} Z`;

  return (
    <Card className="lg:col-span-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h4 className="text-lg font-bold text-text-main">Revenue Analytics</h4>
          <p className="text-sm text-text-muted font-medium">
            Comparison vs Previous Period
          </p>
        </div>
        <div className="flex gap-2">
          {periods.map((period) => (
            <button
              key={period}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                activePeriod === period
                  ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300"
                  : "bg-white border-slate-200 text-slate-400 hover:bg-slate-50"
              }`}
              onClick={() => setActivePeriod(period)}
            >
              {period}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="h-64 relative">
        <svg
          className="w-full h-full overflow-visible"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
            </linearGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Grid lines */}
          {[0, 50, 100, 150, 200].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2={width}
              y2={y}
              stroke="#F1F5F9"
              strokeDasharray="4"
              strokeWidth="1"
            />
          ))}

          {/* Area fill */}
          <path d={areaPath} fill="url(#areaGradient)" />

          {/* Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#3B82F6"
            strokeWidth="3"
            strokeLinecap="round"
            filter="url(#glow)"
          />
        </svg>

        {/* Tooltip dot */}
        <div
          className="absolute group cursor-pointer"
          style={{
            top: `${(getY(points[Math.floor(points.length / 2)].value) / height) * 100}%`,
            left: "50%",
            transform: "translate(-50%, -50%)",
          }}
        >
          <div className="size-4 bg-primary border-[3px] border-white rounded-full shadow-lg transition-transform hover:scale-125" />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-xl whitespace-nowrap">
            PKR {points[Math.floor(points.length / 2)].value.toLocaleString()}
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45" />
          </div>
        </div>
      </div>

      {/* Date labels */}
      <div className="flex justify-between mt-4 px-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        {points
          .filter((_, i) => i % Math.max(1, Math.floor(points.length / 6)) === 0 || i === points.length - 1)
          .map((point) => (
            <span key={point.date}>{point.date}</span>
          ))}
      </div>
    </Card>
  );
}

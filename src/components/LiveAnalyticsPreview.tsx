import { useState } from "react";
import { motion } from "framer-motion";
import { playTab } from "../utils/soundEffects";

type RangeKey = "7D" | "30D" | "90D";

const SERIES: Record<
  RangeKey,
  {
    revenue: string;
    delta: string;
    accuracy: string;
    points: Array<{ label: string; value: number; forecast: number }>;
  }
> = {
  "7D": {
    revenue: "$48.2K",
    delta: "+14.2%",
    accuracy: "96.4%",
    points: [
      { label: "Mon", value: 42, forecast: 40 },
      { label: "Tue", value: 58, forecast: 52 },
      { label: "Wed", value: 51, forecast: 54 },
      { label: "Thu", value: 68, forecast: 62 },
      { label: "Fri", value: 74, forecast: 70 },
      { label: "Sat", value: 64, forecast: 66 },
      { label: "Sun", value: 86, forecast: 80 },
    ],
  },
  "30D": {
    revenue: "$194.6K",
    delta: "+21.8%",
    accuracy: "95.8%",
    points: [
      { label: "W1", value: 48, forecast: 45 },
      { label: "W2", value: 62, forecast: 58 },
      { label: "W3", value: 59, forecast: 60 },
      { label: "W4", value: 79, forecast: 72 },
      { label: "W5", value: 88, forecast: 82 },
      { label: "W6", value: 94, forecast: 89 },
    ],
  },
  "90D": {
    revenue: "$612.0K",
    delta: "+34.5%",
    accuracy: "95.1%",
    points: [
      { label: "Jan", value: 38, forecast: 36 },
      { label: "Feb", value: 52, forecast: 50 },
      { label: "Mar", value: 67, forecast: 64 },
      { label: "Apr", value: 73, forecast: 70 },
      { label: "May", value: 84, forecast: 80 },
      { label: "Jun", value: 96, forecast: 91 },
    ],
  },
};

export function LiveAnalyticsPreview() {
  const [range, setRange] = useState<RangeKey>("30D");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const data = SERIES[range];
  const activePoint = hoverIdx !== null ? data.points[hoverIdx] : data.points[data.points.length - 1];

  return (
    <div
      className="flex h-full w-full flex-col justify-between bg-[#141414] p-4 text-[#f2ede4] sm:p-5"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top KPI + Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#a3a3a3]">
            Live BI Forecast · {range}
          </span>
          <div className="mt-0.5 flex items-baseline gap-2.5">
            <span className="font-display text-xl font-semibold tabular-nums sm:text-2xl">
              {data.revenue}
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#4ade80]">{data.delta}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-[2.5px] border border-white/15 bg-[#1e1e1e] p-0.5">
          {(["7D", "30D", "90D"] as RangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                playTab();
                setRange(key);
                setHoverIdx(null);
              }}
              className={`rounded-[2px] px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                range === key
                  ? "bg-[#B39CFF] text-[#0E0E10]"
                  : "text-[#a1a1aa] hover:text-[#f3efe7]"
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Bar Chart */}
      <div className="my-auto flex h-32 items-end gap-2 pt-4 sm:h-40 sm:gap-3">
        {data.points.map((pt, idx) => {
          const isHovered = hoverIdx === idx;
          return (
            <div
              key={`${range}-${pt.label}`}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
            >
              <div className="relative flex h-full w-full items-end gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${pt.value}%` }}
                  transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-full rounded-t-[2px] transition-colors ${
                    isHovered ? "bg-[#B39CFF]" : "bg-[#B39CFF]/75"
                  }`}
                />
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${pt.forecast}%` }}
                  transition={{ duration: 0.45, delay: idx * 0.04 + 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="w-1/2 rounded-t-[2px] bg-[#38BDF8]/40"
                />
              </div>
              <span className="font-mono text-[9px] uppercase text-[#a1a1aa]">
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Live Hover Readout Footer */}
      <div className="flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px] text-[#a1a1aa]">
        <span>
          {activePoint.label}: Actual {activePoint.value}k · Forecast {activePoint.forecast}k
        </span>
        <span className="font-semibold text-[#B39CFF]">Model {data.accuracy}</span>
      </div>
    </div>
  );
}

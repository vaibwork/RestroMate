import { useState } from "react";

export function RevenueAreaChart({
  data = [],
  formatValue = (v) => String(v),
  height = 220,
  accentColor = "#234a38",
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data.length) return null;

  const width = 640;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const niceMax = maxVal * 1.15;

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (data.length - 1)) * innerW;
    const y = padTop + innerH - ((Number(d.value) || 0) / niceMax) * innerH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const gridTicks = [0, 0.33, 0.66, 1].map((ratio) => ({
    y: padTop + innerH * (1 - ratio),
    val: niceMax * ratio,
  }));

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible select-none"
        role="img"
        aria-label="Revenue trend chart"
      >
        <defs>
          <linearGradient id="restroAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="#edf0e9"
              strokeDasharray={idx === 0 ? undefined : "4 4"}
            />
            <text
              x={padLeft - 8}
              y={tick.y + 4}
              textAnchor="end"
              className="fill-[#899283] text-[10px] font-semibold"
            >
              {formatValue(tick.val)}
            </text>
          </g>
        ))}

        <path d={areaPath} fill="url(#restroAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={pt.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={pt.x - innerW / Math.max(data.length * 2, 2)}
                y={padTop}
                width={innerW / Math.max(data.length, 1)}
                height={innerH + padBottom}
                fill="transparent"
              />
              {isHovered && (
                <line
                  x1={pt.x}
                  y1={padTop}
                  x2={pt.x}
                  y2={padTop + innerH}
                  stroke="#ef794d"
                  strokeDasharray="3 3"
                  strokeWidth="1.5"
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5.5 : 3.5}
                fill={isHovered ? "#ef794d" : "#ffffff"}
                stroke={isHovered ? "#ffffff" : accentColor}
                strokeWidth="2.2"
              />
              {(data.length <= 10 || idx % 2 === 0 || idx === data.length - 1) && (
                <text
                  x={pt.x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10px] font-semibold ${
                    isHovered ? "fill-[#20291f] font-bold" : "fill-[#899283]"
                  }`}
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 rounded-xl border border-[#e3e8df] bg-[#20291f] px-3 py-2 text-xs text-white shadow-lg"
          style={{
            left: `clamp(12px, ${(activePoint.x / width) * 100}%, calc(100% - 140px))`,
            transform: "translateX(-25%)",
          }}
        >
          <p className="font-bold text-[#f6a17f]">{activePoint.label}</p>
          <p className="mt-0.5 font-extrabold">{formatValue(activePoint.value)}</p>
          {activePoint.orders !== undefined && (
            <p className="text-[11px] text-white/75">{activePoint.orders} orders</p>
          )}
        </div>
      )}
    </div>
  );
}

export function InteractiveBarChart({
  data = [],
  formatValue = (v) => String(v),
  barColor = "#234a38",
  highlightColor = "#ef794d",
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 1);

  return (
    <div className="space-y-3">
      {data.map((item, idx) => {
        const pct = Math.max(4, Math.round(((Number(item.value) || 0) / maxVal) * 100));
        const active = hoveredIdx === idx;
        return (
          <div
            key={item.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="group cursor-default"
          >
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#3d4c3e]">{item.label}</span>
              <span className="font-extrabold text-[#20291f]">
                {formatValue(item.value)}
                {item.meta ? (
                  <span className="ml-1.5 font-medium text-[#899283]">
                    ({item.meta})
                  </span>
                ) : null}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f1f4ee]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  backgroundColor: active ? highlightColor : item.color || barColor,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutBreakdownChart({
  segments = [],
  centerLabel = "Total",
  centerValue = "",
  formatValue = (v) => String(v),
}) {
  const [activeIdx, setActiveIdx] = useState(null);
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0) || 1;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const computed = segments.reduce(
    (acc, seg, idx) => {
      const value = Number(seg.value) || 0;
      const pct = value / total;
      const dash = pct * circumference;
      const offset = -acc.cumulative * circumference;
      acc.items.push({
        ...seg,
        idx,
        pct: Math.round(pct * 100),
        dash,
        offset,
      });
      acc.cumulative += pct;
      return acc;
    },
    { cumulative: 0, items: [] },
  ).items;

  const focused = activeIdx !== null ? computed[activeIdx] : null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative grid size-40 shrink-0 place-items-center">
        <svg viewBox="0 0 140 140" className="size-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#f1f4ee"
            strokeWidth="18"
          />
          {computed.map((seg) => (
            <circle
              key={seg.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeIdx === seg.idx ? 22 : 18}
              strokeDasharray={`${seg.dash} ${circumference}`}
              strokeDashoffset={seg.offset}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setActiveIdx(seg.idx)}
              onMouseLeave={() => setActiveIdx(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#899283]">
            {focused ? focused.label : centerLabel}
          </span>
          <span className="mt-0.5 text-lg font-black text-[#20291f]">
            {focused ? `${focused.pct}%` : centerValue}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {computed.map((seg) => (
          <div
            key={seg.label}
            onMouseEnter={() => setActiveIdx(seg.idx)}
            onMouseLeave={() => setActiveIdx(null)}
            className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
              activeIdx === seg.idx ? "bg-[#f5f8f2]" : "hover:bg-[#fafbf8]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-bold text-[#20291f]">{seg.label}</span>
            </div>
            <div className="text-right">
              <span className="font-extrabold text-[#20291f]">
                {formatValue(seg.value)}
              </span>
              <span className="ml-1.5 font-semibold text-[#899283]">
                {seg.pct}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

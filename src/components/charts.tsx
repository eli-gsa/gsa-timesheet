"use client";

// Hand-rolled SVG charts, ported 1:1 (same padding/scaling math) from the
// prototype's barChartV/barChartH/pieChart/lineChartMulti so the rebuild's
// charts look and behave exactly like hours-ledger.html's. No charting
// library — the prototype didn't use one either.

import { useRef, useState } from "react";

export type ChartDatum = { label: string; value: number; color: string };

// ---------------------------------------------------------------- hover tooltip
type Tip = { x: number; y: number; boxW: number; title: string; rows: string[] };

function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const at = (e: { clientX: number; clientY: number }, title: string, rows: string[]) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, boxW: r.width, title, rows });
  };
  const hide = () => setTip(null);
  return { ref, tip, at, hide };
}

function TipBox({ tip }: { tip: Tip | null }) {
  if (!tip) return null;
  const flip = tip.x > tip.boxW * 0.6;
  return (
    <div
      className="pointer-events-none absolute z-20 whitespace-nowrap rounded-lg bg-[#1c1b19] px-2.5 py-1.5 text-[12px] leading-snug text-white shadow-[0_6px_18px_rgba(11,11,11,0.28)]"
      style={{
        left: tip.x,
        top: tip.y,
        transform: `translate(${flip ? "calc(-100% - 12px)" : "12px"}, calc(-100% - 10px))`,
      }}
      role="status"
    >
      <div className="font-semibold">{tip.title}</div>
      {tip.rows.map((r, i) => (
        <div key={i} className="tabular-nums text-white/85">
          {r}
        </div>
      ))}
    </div>
  );
}

// Pointer position in the SVG's own coordinate system (the SVG scales to fit).
function svgPoint(svg: SVGSVGElement, e: { clientX: number; clientY: number }) {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

function hoursText(v: number) {
  return `${v.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")} h`;
}

function niceMax(max: number) {
  return Math.ceil(max / 5) * 5 || 1;
}

// ---------------------------------------------------------------- Bar (vertical)
export function BarChartV({
  data,
  fmt,
  width = 560,
  height = 260,
  xLabel,
  yLabel,
}: {
  data: ChartDatum[];
  fmt?: (v: number) => string;
  width?: number;
  height?: number;
  xLabel?: string;
  yLabel?: string;
}) {
  const showXLabel = !!xLabel,
    showYLabel = !!yLabel;
  const w = width,
    h = height;
  const padL = 40 + (showYLabel ? 16 : 0),
    padR = 14,
    padT = 14,
    padB = 60 + (showXLabel ? 14 : 0);
  const plotW = w - padL - padR,
    plotH = h - padT - padB;
  const n = data.length;
  const max = Math.max(...data.map((d) => d.value), 0.0001);
  const nMax = niceMax(max);
  const slot = n ? plotW / n : plotW;
  const barW = Math.max(10, Math.min(48, slot * 0.55));
  const baseline = padT + plotH;
  const Y = (v: number) => padT + plotH - (v / nMax) * plotH;
  const fmtFn = fmt ?? ((v: number) => String(v));
  const { ref, tip, at, hide } = useTip();
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div ref={ref} className="relative" style={{ maxWidth: w }}>
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: w }} height={h}>
      <line className="axisline" x1={padL} x2={padL} y1={padT} y2={baseline} stroke="var(--border-strong,#d8d6ce)" />
      <line className="axisline" x1={padL} x2={w - padR} y1={baseline} y2={baseline} stroke="var(--border-strong,#d8d6ce)" />
      {[0, 1, 2, 3, 4].map((g) => {
        const gv = (nMax * g) / 4;
        const gy = Y(gv);
        return (
          <g key={g}>
            <line x1={padL} x2={w - padR} y1={gy} y2={gy} stroke="#e7e6df" strokeWidth={1} />
            <text x={padL - 6} y={gy + 3} textAnchor="end" fontSize={10} fill="#6b6963">
              {Math.round(gv)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const cx = padL + slot * i + slot / 2;
        const by = Y(d.value);
        const bh = Math.max(1, baseline - by);
        const lY = baseline + 14;
        return (
          <g key={i}>
            {hover === i && <rect x={padL + slot * i} y={padT} width={slot} height={plotH} fill="rgba(11,11,11,0.04)" />}
            <rect x={cx - barW / 2} y={by} width={barW} height={bh} rx={4} fill={d.color} opacity={hover === null || hover === i ? 1 : 0.55} />
            <text x={cx} y={by - 6} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="#0b0b0b">
              {fmtFn(d.value)}
            </text>
            <text
              x={cx}
              y={lY}
              textAnchor="end"
              fontSize={10}
              fill="#52514e"
              transform={`rotate(-35 ${cx} ${lY})`}
            >
              {d.label}
            </text>
            <rect
              x={padL + slot * i}
              y={padT}
              width={slot}
              height={plotH + 4}
              fill="transparent"
              style={{ cursor: "default" }}
              onMouseEnter={() => setHover(i)}
              onMouseMove={(e) => at(e, d.label, [hoursText(d.value)])}
              onMouseLeave={() => {
                setHover(null);
                hide();
              }}
            />
          </g>
        );
      })}
      {showYLabel && (
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          fontSize={10.5}
          fill="#6b6963"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
        >
          {yLabel}
        </text>
      )}
      {showXLabel && (
        <text x={padL + plotW / 2} y={h - 6} textAnchor="middle" fontSize={10.5} fill="#6b6963">
          {xLabel}
        </text>
      )}
    </svg>
    <TipBox tip={tip} />
    </div>
  );
}

// --------------------------------------------------------------- Bar (horizontal)
export function BarChartH({
  data,
  fmt,
  width = 560,
  leftLabelW = 120,
}: {
  data: ChartDatum[];
  fmt?: (v: number) => string;
  width?: number;
  leftLabelW?: number;
}) {
  const w = width,
    barH = 20,
    gap = 12,
    rightPad = 64;
  const max = Math.max(...data.map((d) => d.value), 0.0001);
  const h = data.length * (barH + gap) + 10;
  const plotW = w - leftLabelW - rightPad;
  const fmtFn = fmt ?? ((v: number) => String(v));
  const { ref, tip, at, hide } = useTip();
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div ref={ref} className="relative" style={{ maxWidth: w }}>
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: w }} height={h}>
      {data.map((d, i) => {
        const y = i * (barH + gap) + 6;
        const bw = Math.max(2, (d.value / max) * plotW);
        return (
          <g key={i}>
            {hover === i && <rect x={0} y={y - gap / 2} width={w} height={barH + gap} rx={4} fill="rgba(11,11,11,0.04)" />}
            <text x={leftLabelW - 8} y={y + barH * 0.7} textAnchor="end" fontSize={11} fill="#52514e">
              {d.label}
            </text>
            <rect x={leftLabelW} y={y} width={bw} height={barH} rx={4} fill={d.color} opacity={hover === null || hover === i ? 1 : 0.55} />
            <text x={leftLabelW + bw + 8} y={y + barH * 0.7} fontSize={11} fontWeight={600} fill="#0b0b0b">
              {fmtFn(d.value)}
            </text>
            <rect
              x={0}
              y={y - gap / 2}
              width={w}
              height={barH + gap}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseMove={(e) => at(e, d.label, [hoursText(d.value)])}
              onMouseLeave={() => {
                setHover(null);
                hide();
              }}
            />
          </g>
        );
      })}
      {data.length === 0 && (
        <text x={leftLabelW} y={16} fontSize={12} fill="#6b6963">
          No data.
        </text>
      )}
    </svg>
    <TipBox tip={tip} />
    </div>
  );
}

// -------------------------------------------------------------------------- Pie
export function PieChartWithLegend({
  data,
  width = 220,
  height = 220,
}: {
  data: ChartDatum[];
  width?: number;
  height?: number;
}) {
  const w = width,
    h = height;
  const cx = w / 2,
    cy = h / 2,
    r = Math.min(cx, cy) - 6;
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  let angle = -Math.PI / 2;
  const slices: React.ReactNode[] = [];
  const { ref, tip, at, hide } = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const hoverProps = (i: number, d: ChartDatum) => ({
    onMouseEnter: () => setHover(i),
    onMouseMove: (e: React.MouseEvent) => at(e, d.label, [hoursText(d.value), `${((d.value / total) * 100).toFixed(1).replace(/\.0$/, "")}%`]),
    onMouseLeave: () => {
      setHover(null);
      hide();
    },
    opacity: hover === null || hover === i ? 1 : 0.55,
  });
  data.forEach((d, i) => {
    const frac = d.value / total;
    if (frac <= 0) return;
    if (frac >= 0.99995) {
      slices.push(<circle key={i} cx={cx} cy={cy} r={r} fill={d.color} {...hoverProps(i, d)} />);
      return;
    }
    const a0 = angle,
      a1 = angle + frac * Math.PI * 2;
    angle = a1;
    const x0 = cx + r * Math.cos(a0),
      y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1),
      y1 = cy + r * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    slices.push(
      <path
        key={i}
        d={`M${cx},${cy} L${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`}
        fill={d.color}
        stroke="#fcfcfb"
        strokeWidth={1.5}
        {...hoverProps(i, d)}
      />
    );
  });

  return (
    <div className="flex gap-5 flex-wrap items-start">
      <div ref={ref} className="relative" style={{ flex: "0 0 auto" }}>
        <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
          {slices}
        </svg>
        <TipBox tip={tip} />
      </div>
      <div className="flex flex-col items-start gap-1.5 overflow-y-auto pr-1" style={{ maxHeight: h }}>
        {data.map((d, i) => {
          const pct = total ? (d.value / total) * 100 : 0;
          return (
            <span
              key={i}
              className={`flex items-center gap-1.5 text-[12px] ${hover === null || hover === i ? "" : "opacity-55"}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color }} />
              {d.label} · <span className="tabular-nums">{d.value.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")}h</span>{" "}
              <span className="text-[#6b6963]">({pct.toFixed(0)}%)</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// -------------------------------------------------------------------- Line (multi)
export function LineChartMulti({
  series,
  labels,
  width = 640,
  height = 220,
  xLabel,
  yLabel,
}: {
  series: { name: string; color: string; values: number[] }[];
  labels: string[];
  width?: number;
  height?: number;
  xLabel?: string;
  yLabel?: string;
}) {
  const showXLabel = !!xLabel,
    showYLabel = !!yLabel;
  const w = width,
    h = height;
  const padL = 40 + (showYLabel ? 16 : 0),
    padR = 14,
    padT = 14,
    padB = 26 + (showXLabel ? 14 : 0);
  const plotW = w - padL - padR,
    plotH = h - padT - padB;
  let max = 0;
  series.forEach((s) => s.values.forEach((v) => { if (v > max) max = v; }));
  max = max <= 0 ? 1 : max;
  const nMax = niceMax(max);
  const n = labels.length;
  const X = (i: number) => padL + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
  const Y = (v: number) => padT + plotH - (v / nMax) * plotH;
  const step = Math.max(1, Math.ceil(n / 7));
  const xTickY = h - 6 - (showXLabel ? 14 : 0);
  const { ref, tip, at, hide } = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  function onMove(e: React.MouseEvent) {
    if (!svgRef.current || n === 0) return;
    const { x } = svgPoint(svgRef.current, e);
    const i = Math.max(0, Math.min(n - 1, n <= 1 ? 0 : Math.round(((x - padL) / plotW) * (n - 1))));
    setHover(i);
    at(
      e,
      labels[i],
      series.map((s) => (series.length > 1 ? `${s.name}: ${hoursText(s.values[i] ?? 0)}` : hoursText(s.values[i] ?? 0)))
    );
  }

  return (
    <div ref={ref} className="relative" style={{ maxWidth: w }}>
    <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: w }} height={h}>
      <line x1={padL} x2={padL} y1={padT} y2={h - padB} stroke="var(--border-strong,#d8d6ce)" />
      <line x1={padL} x2={w - padR} y1={h - padB} y2={h - padB} stroke="var(--border-strong,#d8d6ce)" />
      {[0, 1, 2, 3, 4].map((g) => {
        const gv = (nMax * g) / 4;
        const gy = Y(gv);
        return (
          <g key={g}>
            <line x1={padL} x2={w - padR} y1={gy} y2={gy} stroke="#e7e6df" strokeWidth={1} />
            <text x={padL - 6} y={gy + 3} textAnchor="end" fontSize={10} fill="#6b6963">
              {Math.round(gv)}
            </text>
          </g>
        );
      })}
      {labels.map((lbl, i) =>
        i % step === 0 ? (
          <text key={i} x={X(i)} y={xTickY} textAnchor="middle" fontSize={10} fill="#6b6963">
            {lbl}
          </text>
        ) : null
      )}
      {showXLabel && (
        <text x={padL + plotW / 2} y={h - 6} textAnchor="middle" fontSize={10.5} fill="#6b6963">
          {xLabel}
        </text>
      )}
      {showYLabel && (
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          fontSize={10.5}
          fill="#6b6963"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
        >
          {yLabel}
        </text>
      )}
      {series.map((s, si) => {
        const pts = s.values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
        const last = s.values.length - 1;
        return (
          <g key={si}>
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {last >= 0 && hover === null && <circle cx={X(last)} cy={Y(s.values[last])} r={4} fill={s.color} stroke="#fcfcfb" strokeWidth={2} />}
            {hover !== null && s.values[hover] !== undefined && (
              <circle cx={X(hover)} cy={Y(s.values[hover])} r={4.5} fill={s.color} stroke="#fcfcfb" strokeWidth={2} />
            )}
          </g>
        );
      })}
      {hover !== null && (
        <line x1={X(hover)} x2={X(hover)} y1={padT} y2={h - padB} stroke="#6b6963" strokeWidth={1} strokeDasharray="3 3" />
      )}
      <rect
        x={padL}
        y={padT}
        width={plotW}
        height={plotH}
        fill="transparent"
        onMouseMove={onMove}
        onMouseLeave={() => {
          setHover(null);
          hide();
        }}
      />
    </svg>
    <TipBox tip={tip} />
    </div>
  );
}

export function ChartLegend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5 text-[11.5px] text-[#52514e]">
          <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: it.color }} />
          {it.name}
        </span>
      ))}
    </div>
  );
}

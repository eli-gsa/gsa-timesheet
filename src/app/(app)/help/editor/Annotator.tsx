"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { baseCanvas, compressCanvas, loadBitmap } from "./imageTools";

// Marks up a screenshot before it is saved: arrows, boxes, blur (pixelate, for names,
// emails and amounts) and numbered markers. Everything is drawn at full picture size;
// the on-screen canvas is just scaled to fit.

type Tool = "arrow" | "box" | "blur" | "marker";
type Op =
  | { t: "arrow"; x1: number; y1: number; x2: number; y2: number }
  | { t: "box"; x: number; y: number; w: number; h: number }
  | { t: "blur"; x: number; y: number; w: number; h: number }
  | { t: "marker"; x: number; y: number; n: number };

const RED = "#e5484d";
const BLUE = "#2a78d6";

function draw(base: HTMLCanvasElement, ctx: CanvasRenderingContext2D, ops: Op[]) {
  const W = base.width;
  ctx.clearRect(0, 0, W, base.height);
  ctx.drawImage(base, 0, 0);
  const lw = Math.max(3, Math.round(W / 260));
  for (const op of ops) {
    if (op.t === "blur") {
      const x = Math.max(0, Math.round(Math.min(op.x, op.x + op.w)));
      const y = Math.max(0, Math.round(Math.min(op.y, op.y + op.h)));
      const w = Math.min(base.width - x, Math.round(Math.abs(op.w)));
      const h = Math.min(base.height - y, Math.round(Math.abs(op.h)));
      if (w < 2 || h < 2) continue;
      const block = Math.max(8, Math.round(W / 90));
      const tmp = document.createElement("canvas");
      tmp.width = Math.max(1, Math.round(w / block));
      tmp.height = Math.max(1, Math.round(h / block));
      tmp.getContext("2d")!.drawImage(ctx.canvas, x, y, w, h, 0, 0, tmp.width, tmp.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h);
      ctx.imageSmoothingEnabled = true;
    } else if (op.t === "box") {
      ctx.strokeStyle = RED;
      ctx.lineWidth = lw;
      ctx.lineJoin = "round";
      ctx.strokeRect(op.x, op.y, op.w, op.h);
    } else if (op.t === "arrow") {
      const { x1, y1, x2, y2 } = op;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = Math.max(16, W / 45);
      ctx.strokeStyle = RED;
      ctx.fillStyle = RED;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 - Math.cos(ang) * head * 0.6, y2 - Math.sin(ang) * head * 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
    } else {
      const r = Math.max(13, W / 55);
      ctx.fillStyle = BLUE;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(2, r / 6);
      ctx.beginPath();
      ctx.arc(op.x, op.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.round(r * 1.15)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(op.n), op.x, op.y + r * 0.06);
    }
  }
}

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: "arrow", label: "Arrow", hint: "Drag from the tail to the point" },
  { id: "box", label: "Box", hint: "Drag a rectangle around something" },
  { id: "blur", label: "Blur", hint: "Drag over names, emails or amounts to hide them" },
  { id: "marker", label: "Number", hint: "Click to drop the next numbered marker (1, 2, 3…)" },
];

export default function Annotator({
  source,
  busy,
  onCancel,
  onDone,
}: {
  source: Blob;
  busy: boolean;
  onCancel: () => void;
  onDone: (result: { blob: Blob; mime: string }) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [tool, setTool] = useState<Tool>("arrow");
  const [ops, setOps] = useState<Op[]>([]);
  const [error, setError] = useState<string | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<Op | null>(null);

  useEffect(() => {
    let live = true;
    loadBitmap(source)
      .then((bmp) => {
        if (!live) return;
        baseRef.current = baseCanvas(bmp);
        const c = canvasRef.current!;
        c.width = baseRef.current.width;
        c.height = baseRef.current.height;
        setReady(true);
      })
      .catch(() => setError("That file couldn't be opened as a picture."));
    return () => {
      live = false;
    };
  }, [source]);

  const paint = useCallback(() => {
    const c = canvasRef.current;
    const b = baseRef.current;
    if (!c || !b) return;
    draw(b, c.getContext("2d")!, preview ? [...ops, preview] : ops);
  }, [ops, preview]);
  useEffect(() => {
    if (ready) paint();
  }, [ready, paint]);

  const pos = (e: React.PointerEvent) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height };
  };
  const make = (a: { x: number; y: number }, b: { x: number; y: number }): Op | null => {
    if (tool === "arrow") return { t: "arrow", x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    if (tool === "box") return { t: "box", x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    if (tool === "blur") return { t: "blur", x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    return null;
  };

  function down(e: React.PointerEvent) {
    if (!ready) return;
    const p = pos(e);
    if (tool === "marker") {
      setOps((o) => [...o, { t: "marker", x: p.x, y: p.y, n: o.filter((x) => x.t === "marker").length + 1 }]);
      return;
    }
    (e.target as Element).setPointerCapture(e.pointerId);
    dragRef.current = p;
  }
  function move(e: React.PointerEvent) {
    if (!dragRef.current) return;
    setPreview(make(dragRef.current, pos(e)));
  }
  function up(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const op = make(dragRef.current, pos(e));
    dragRef.current = null;
    setPreview(null);
    if (!op) return;
    const tiny = op.t === "arrow" ? Math.hypot(op.x2 - op.x1, op.y2 - op.y1) < 12 : op.t === "marker" ? false : Math.abs(op.w) < 8 || Math.abs(op.h) < 8;
    if (!tiny) setOps((o) => [...o, op]);
  }

  async function finish() {
    const b = baseRef.current;
    if (!b) return;
    setError(null);
    const out = document.createElement("canvas");
    out.width = b.width;
    out.height = b.height;
    draw(b, out.getContext("2d")!, ops);
    const res = await compressCanvas(out);
    if (!res) {
      setError("Couldn't get that picture under 2 MB. Try a smaller screenshot.");
      return;
    }
    onDone(res);
  }

  const hint = TOOLS.find((t) => t.id === tool)!.hint;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            className={`rounded-md border px-2.5 py-1 text-[12.5px] ${
              tool === t.id ? "border-[#2a78d6] bg-[#e8f0fb] font-semibold text-[#1f3a5f]" : "border-[#d8d6ce] bg-white hover:bg-[#f3f2ee]"
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-[#e7e6df]" />
        <button
          onClick={() => setOps((o) => o.slice(0, -1))}
          disabled={ops.length === 0}
          className="btn btn-sm"
        >
          Undo
        </button>
        <button
          onClick={() => setOps([])}
          disabled={ops.length === 0}
          className="btn btn-sm"
        >
          Clear marks
        </button>
        <span className="text-[12px] text-[#6b6963]">{hint}</span>
      </div>
      <div className="overflow-auto rounded-lg border border-[#e7e6df] bg-[#f3f2ee] p-2">
        <canvas
          ref={canvasRef}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          className="mx-auto block h-auto max-h-[56vh] w-auto max-w-full cursor-crosshair rounded-md bg-white shadow"
          style={{ touchAction: "none" }}
        />
      </div>
      {error && <p className="text-[12.5px] text-[#b3261e]">{error}</p>}
      <div className="flex gap-2">
        <button
          onClick={finish}
          disabled={!ready || busy}
          className="btn btn-primary"
        >
          {busy ? "Saving…" : "Save screenshot"}
        </button>
        <button onClick={onCancel} disabled={busy} className="btn">
          Cancel
        </button>
      </div>
    </div>
  );
}

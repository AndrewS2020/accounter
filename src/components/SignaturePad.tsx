import React, { useRef, useState, useEffect, useCallback } from "react";
import { Button, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DrawIcon from "@mui/icons-material/Draw";

interface SignaturePadProps {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
}

const INK_COLORS = [
  { label: "Синій (ручка)", value: "#1e3a8a" },
  { label: "Чорний", value: "#0f172a" },
];

function trimCanvasToDataUrl(canvas: HTMLCanvasElement): string | undefined {
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;

  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return undefined;

  const padding = 8;
  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + padding * 2);

  const trimmed = document.createElement("canvas");
  trimmed.width = cropW;
  trimmed.height = cropH;
  const trimmedCtx = trimmed.getContext("2d");
  if (!trimmedCtx) return undefined;

  trimmedCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return trimmed.toDataURL("image/png");
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ value, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].value);
  const [hasStrokes, setHasStrokes] = useState(false);

  const initCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, []);

  useEffect(() => {
    initCanvasSize();
    window.addEventListener("resize", initCanvasSize);
    return () => window.removeEventListener("resize", initCanvasSize);
  }, [initCanvasSize]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    initCanvasSize();
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPointRef.current = pt;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    setHasStrokes(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !lastPointRef.current) return;

    const pt = getPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = e.pointerType === "pen" && e.pressure > 0 ? Math.max(1.2, e.pressure * 3.2) : 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const trimmedUrl = trimCanvasToDataUrl(canvas);
    onChange(trimmedUrl);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
    setHasStrokes(false);
    onChange(undefined);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <DrawIcon fontSize="small" className="text-blue-600" />
          <Typography variant="subtitle2" className="font-bold text-slate-900">
            Підпис ФОП (для рахунків та актів)
          </Typography>
        </div>

        <div className="flex items-center gap-2">
          {INK_COLORS.map((color) => (
            <button
              key={color.value}
              type="button"
              onClick={() => setInkColor(color.value)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition ${
                inkColor === color.value
                  ? "border-blue-600 bg-blue-50 text-blue-900 font-semibold"
                  : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
              }`}
            >
              <span
                className="w-3 h-3 rounded-full inline-block"
                style={{ backgroundColor: color.value }}
              />
              {color.label}
            </button>
          ))}

          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<DeleteOutlineIcon />}
            onClick={handleClear}
            disabled={!value && !hasStrokes}
          >
            Очистити
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative rounded-lg border-2 border-dashed border-slate-300 bg-white overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full h-36 cursor-crosshair block touch-none"
          />
          {!hasStrokes && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Намалюйте підпис мишкою або пальцем тут
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-600 mb-2">
            Попередній перегляд у документі:
          </div>
          <div className="flex-1 flex flex-col justify-end min-h-[76px]">
            {value ? (
              <img
                src={value}
                alt="Підпис ФОП"
                className="h-20 object-contain object-left mb-1"
              />
            ) : (
              <div className="text-xs text-slate-400 italic mb-2">
                Підпис ще не додано
              </div>
            )}
            <div className="border-b border-slate-800 pb-0.5 flex justify-between items-end text-[11px]">
              <span className="text-slate-500">(підпис)</span>
              <span className="text-slate-700 font-medium">ФОП</span>
            </div>
          </div>
        </div>
      </div>

      <Typography variant="caption" className="text-slate-500 block">
        Після малювання натисніть <strong>«Зберегти реквізити»</strong>, щоб зберегти підпис у базу.
      </Typography>
    </div>
  );
};

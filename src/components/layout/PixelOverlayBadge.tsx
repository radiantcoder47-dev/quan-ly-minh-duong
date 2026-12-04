"use client";

import React from "react";
import { Ruler } from "lucide-react";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";

interface PixelTagProps {
  label: string;
  width?: number;
  height?: number;
  className?: string;
}

export function PixelTag({
  label,
  width,
  height,
  className = "",
}: PixelTagProps) {
  const { showPixelInspector } = useViewportLayout();
  if (!showPixelInspector) return null;

  const sizePart =
    width !== undefined && height !== undefined
      ? `${width}×${height}px`
      : width !== undefined
      ? `W:${width}px`
      : height !== undefined
      ? `H:${height}px`
      : "";

  return (
    <span
      className={`pointer-events-none inline-flex items-center gap-1 rounded bg-fuchsia-600/90 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white shadow-xs ${className}`}
    >
      {label} {sizePart}
    </span>
  );
}

export function PixelViewportHud() {
  const { showPixelInspector, metrics, isMounted } = useViewportLayout();
  if (!showPixelInspector || !isMounted) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 right-3 z-50 flex items-center gap-1.5 rounded-full border border-fuchsia-400 bg-slate-900/95 px-3 py-1.5 font-mono text-[11px] font-semibold text-white shadow-lg">
      <Ruler className="h-3.5 w-3.5 text-fuchsia-400" />
      <span>
        Browser: {metrics.viewportWidth}×{metrics.viewportHeight}px •{" "}
        {metrics.activeMode === "pc" ? "PC" : "Điện thoại"}
        {metrics.isSimulatedMobileOnPc ? " (Giả lập)" : ""} • Core:{" "}
        {metrics.contentWidth}px
      </span>
    </div>
  );
}

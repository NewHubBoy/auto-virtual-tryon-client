"use client";

import { useEditor, createShapeId, AssetRecordType } from "tldraw";
import { type IWidgetShape } from "./widget-shape";
import { sendWidgetsToBack } from "@/app/page";
import { useEffect, useRef } from "react";

// Layout constants
const ROW_H = 160;
const HEADER_H = 28;
const FOOTER_H = 48;
const PAD = 10;
const GAP = 8;

function calcHeight(rows: number) {
  return HEADER_H + rows * ROW_H + (rows - 1) * GAP + FOOTER_H + PAD * 2;
}

export function ActionChangeWidget({ shape }: { shape: IWidgetShape }) {
  const editor = useEditor();
  const prevRowCount = useRef<number | null>(null);

  const p = shape.props.widgetProps || {};

  const personImages: string[] = p.personImages ?? [];
  const actionImages: string[] = p.actionImages ?? [];
  const personOriginals: string[] = p.personOriginalImages ?? [];
  const actionOriginals: string[] = p.actionOriginalImages ?? [];

  const rowCount = Math.max(1, personImages.length, actionImages.length);

  useEffect(() => {
    if (prevRowCount.current !== null && prevRowCount.current !== rowCount) {
      const newH = calcHeight(rowCount);
      editor.updateShape({
        id: shape.id,
        type: "custom-widget",
        props: { h: newH },
      } as any);
    }
    prevRowCount.current = rowCount;
  }, [rowCount, editor, shape.id]);

  const updateProps = (updates: Record<string, any>) => {
    editor.updateShape({
      id: shape.id,
      type: "custom-widget",
      props: {
        widgetProps: {
          ...shape.props.widgetProps,
          ...updates,
        },
      },
    } as any);
  };

  const removePersonImage = (idx: number) => {
    const next = personImages.filter((_, i) => i !== idx);
    const nextOrig = personOriginals.filter((_, i) => i !== idx);
    updateProps({ personImages: next, personOriginalImages: nextOrig });
  };

  const removeActionImage = (idx: number) => {
    const next = actionImages.filter((_, i) => i !== idx);
    const nextOrig = actionOriginals.filter((_, i) => i !== idx);
    updateProps({ actionImages: next, actionOriginalImages: nextOrig });
  };

  const handleChange = () => {
    if (personImages.length === 0 || actionImages.length === 0) return;

    const bounds = editor.getShapePageBounds(shape.id);
    if (!bounds) return;

    const IMG_W = 240;
    const IMG_H = 320;
    const GRID_GAP = 20;

    const startX = bounds.maxX + 40;
    const startY = bounds.y;

    const allImages = [
      ...personImages.map((src, i) => ({ name: `person_${i}.png`, src })),
      ...actionImages.map((src, i) => ({ name: `action_${i}.png`, src })),
    ];

    const assets = allImages.map((img) => ({
      id: AssetRecordType.createId(),
      typeName: "asset" as const,
      type: "image" as const,
      meta: {},
      props: {
        name: img.name,
        src: img.src,
        w: IMG_W,
        h: IMG_H,
        fileSize: 1024,
        mimeType: "image/png",
        isAnimated: false,
      },
    }));

    editor.createAssets(assets);
    editor.createShapes(
      assets.map((asset, i) => ({
        id: createShapeId(),
        type: "image" as const,
        x: startX + (i % 4) * (IMG_W + GRID_GAP),
        y: startY + Math.floor(i / 4) * (IMG_H + GRID_GAP),
        props: { assetId: asset.id, w: IMG_W, h: IMG_H },
      }))
    );

    sendWidgetsToBack(editor);
  };

  return (
    <div className="flex flex-col w-full h-full bg-white/80 dark:bg-black/80 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] ring-1 ring-black/5 dark:ring-white/10 overflow-hidden pointer-events-auto transition-shadow hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)]">

      {/* Column Headers */}
      <div className="flex px-2.5 pt-2 gap-2.5">
        <div className="flex-1 text-center text-[10px] uppercase tracking-widest font-bold text-black/30 dark:text-white/30">
          Person
        </div>
        <div className="flex-1 text-center text-[10px] uppercase tracking-widest font-bold text-black/30 dark:text-white/30">
          Action
        </div>
      </div>

      {/* Scrollable Rows Area */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-1" style={{ minHeight: 0 }}>
        <div className="flex flex-col gap-2">
          {Array.from({ length: rowCount }).map((_, rowIdx) => (
            <div key={rowIdx} className="flex gap-2.5" style={{ height: ROW_H }}>
              <ImageSlot
                image={personImages[rowIdx] || ""}
                onClear={() => removePersonImage(rowIdx)}
              />
              <ImageSlot
                image={actionImages[rowIdx] || ""}
                onClear={() => removeActionImage(rowIdx)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Footer / Action Button */}
      <div className="px-2.5 pb-2.5 pt-1">
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleChange}
          className="w-full py-2.5 rounded-xl border border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] text-foreground text-xs font-semibold shadow-sm active:scale-[0.98] transition-all hover:bg-black/5 dark:hover:bg-white/5 outline-none flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70"><circle cx="12" cy="5" r="3" /><path d="M12 8v4" /><path d="m6 20 3-8" /><path d="m18 20-3-8" /><path d="M9 12h6" /><path d="m7 18 10 0" /></svg>
          {p.buttonText || "Change Action"}
          {personImages.length > 0 && actionImages.length > 0 && (
            <span className="text-[10px] opacity-50 ml-1">
              ({personImages.length}×{actionImages.length})
            </span>
          )}
        </button>
      </div>

    </div>
  );
}

function ImageSlot({ image, onClear }: { image: string; onClear: () => void }) {
  if (image) {
    return (
      <div className="flex-1 relative rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 group">
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover pointer-events-none select-none"
        />
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClear}
          title="Remove"
          className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center rounded-full bg-black/40 text-white text-[9px] opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-md hover:bg-black/60 active:scale-95"
        >
          ✕
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-black/10 dark:border-white/10 bg-transparent text-black/25 dark:text-white/25 text-[10px] uppercase tracking-wider font-semibold gap-1.5 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
      <svg className="w-4 h-4 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
    </div>
  );
}

"use client";

import { Tldraw, useEditor, createShapeId, AssetRecordType } from "tldraw";
import "tldraw/tldraw.css";
import { useEffect } from "react";
import { UiOverlay } from "@/components/ui-overlay";
import { LeftToolbar } from "@/components/left-toolbar";
import { WidgetShapeUtil } from "@/components/widgets/widget-shape";
import { WIDGET_REGISTRY } from "@/components/widgets/registry";

const customShapeUtils = [WidgetShapeUtil];

const IMG_W = 240;
const IMG_H = 320;
const GRID_GAP = 20;

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = IMG_W;
      canvas.height = IMG_H;
      const ctx = canvas.getContext("2d")!;
      // Cover: fill entire area, center-crop excess
      const scale = Math.max(IMG_W / img.naturalWidth, IMG_H / img.naturalHeight);
      const sw = img.naturalWidth * scale;
      const sh = img.naturalHeight * scale;
      ctx.drawImage(img, (IMG_W - sw) / 2, (IMG_H - sh) / 2, sw, sh);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function gridPositions(count: number, cx: number, cy: number) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
  const totalW = cols * IMG_W + (cols - 1) * GRID_GAP;
  const rows = Math.ceil(count / cols);
  const totalH = rows * IMG_H + (rows - 1) * GRID_GAP;
  const ox = cx - totalW / 2;
  const oy = cy - totalH / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: ox + (i % cols) * (IMG_W + GRID_GAP),
    y: oy + Math.floor(i / cols) * (IMG_H + GRID_GAP),
  }));
}

function DropZoneHandler() {
  const editor = useEditor();

  useEffect(() => {
    const handleDrop = async (e: DragEvent) => {
      // Widget drop (existing)
      if (e.dataTransfer?.types.includes("application/tldraw-custom-widget")) {
        e.preventDefault();
        e.stopPropagation();
        const widgetId = e.dataTransfer.getData("application/tldraw-custom-widget");
        const widget = WIDGET_REGISTRY[widgetId];
        if (!widget) return;
        const point = editor.screenToPage({ x: e.clientX, y: e.clientY });
        editor.createShape({
          type: "custom-widget",
          x: point.x - widget.defaultSize.w / 2,
          y: point.y - widget.defaultSize.h / 2,
          props: {
            w: widget.defaultSize.w,
            h: widget.defaultSize.h,
            widgetId,
            widgetProps: widget.defaultWidgetProps || {},
          },
        } as any);
        return;
      }

      // Image file drop — resize to 540×960 and grid-arrange
      const files = Array.from(e.dataTransfer?.files ?? []);
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) return;

      e.preventDefault();
      e.stopPropagation();

      const point = editor.screenToPage({ x: e.clientX, y: e.clientY });
      const dataUrls = await Promise.all(images.map(resizeImage));
      const positions = gridPositions(dataUrls.length, point.x, point.y);

      const assets = dataUrls.map((src, i) => ({
        id: AssetRecordType.createId(),
        typeName: "asset" as const,
        type: "image" as const,
        meta: {},
        props: {
          name: images[i].name,
          src,
          w: IMG_W,
          h: IMG_H,
          fileSize: images[i].size,
          mimeType: images[i].type,
          isAnimated: false,
        },
      }));

      editor.createAssets(assets);
      editor.createShapes(
        assets.map((asset, i) => ({
          id: createShapeId(),
          type: "image" as const,
          x: positions[i].x,
          y: positions[i].y,
          props: { assetId: asset.id, w: IMG_W, h: IMG_H },
        }))
      );
    };

    const handleDragOver = (e: DragEvent) => {
      const types = e.dataTransfer?.types;
      if (
        types?.includes("application/tldraw-custom-widget") ||
        types?.includes("Files")
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
      }
    };

    window.addEventListener("drop", handleDrop, { capture: true });
    window.addEventListener("dragover", handleDragOver, { capture: true });
    return () => {
      window.removeEventListener("drop", handleDrop, { capture: true });
      window.removeEventListener("dragover", handleDragOver, { capture: true });
    };
  }, [editor]);

  return null;
}

export default function Home() {
  return (
    <div className="fixed inset-0 w-screen h-screen">
      <Tldraw
        licenseKey="tldraw-2026-07-08/WyJrVk5QQWJfXyIsWyIqIl0sMTYsIjIwMjYtMDctMDgiXQ.OTfC0MP6/7TAdSV9ZF97Lk8DGIeKTF5BKzQMOsh8VEld7lGvlZl5PiKpQqh7fm5xircYNBhh6+7SHLClJYBe6A"
        shapeUtils={customShapeUtils}
        onMount={(editor) => {
          // 开启网格显示和网格对齐
          editor.updateInstanceState({ isGridMode: true });
          // 开启智能对齐模式（组件靠近时自动显示辅助线并吸附）
          editor.user.updateUserPreferences({ isSnapMode: true });
        }}
      >
        <LeftToolbar />
        <DropZoneHandler />
      </Tldraw>

      {/* Our custom shadcn/ui overlay */}
      <UiOverlay />
    </div>
  );
}

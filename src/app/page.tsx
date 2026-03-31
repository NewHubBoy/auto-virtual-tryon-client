"use client";

import { Tldraw, useEditor, createShapeId, AssetRecordType, type TLShapeId } from "tldraw";
import "tldraw/tldraw.css";
import { useEffect, useRef } from "react";
import { UiOverlay } from "@/components/ui-overlay";
import { LeftToolbar } from "@/components/left-toolbar";
import { WidgetShapeUtil } from "@/components/widgets/widget-shape";
import { WIDGET_REGISTRY } from "@/components/widgets/registry";

const customShapeUtils = [WidgetShapeUtil];

const IMG_W = 240;
const IMG_H = 320;
const GRID_GAP = 20;

export function sendWidgetsToBack(editor: ReturnType<typeof useEditor>) {
  const widgetIds = editor
    .getCurrentPageShapes()
    .filter((s) => (s as any).type === "custom-widget")
    .map((s) => s.id);
  if (widgetIds.length > 0) editor.sendToBack(widgetIds);
}

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = IMG_W;
      canvas.height = IMG_H;
      const ctx = canvas.getContext("2d")!;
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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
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
  const originals = useRef(new Map<string, { x: number; y: number }>());

  useEffect(() => {
    // Track original positions of image shapes when they first move
    const unsub = editor.store.listen(
      (entry) => {
        for (const [id, [prev, next]] of Object.entries(entry.changes.updated)) {
          if (
            prev.typeName === "shape" &&
            (prev as any).type === "image" &&
            next.typeName === "shape" &&
            (next as any).type === "image"
          ) {
            if (!originals.current.has(id)) {
              originals.current.set(id, { x: (prev as any).x, y: (prev as any).y });
            }
          }
        }
      },
      { source: "user", scope: "document" }
    );

    // On pointer up after drag, check if image was dropped onto a widget
    const handlePointerUp = () => {
      const entries = [...originals.current.entries()];
      if (entries.length === 0) return;
      originals.current.clear();

      for (const [imageId, origPos] of entries) {
        const shapeId = imageId as unknown as TLShapeId;
        const imageShape = editor.getShape(shapeId);
        if (!imageShape || imageShape.type !== "image") continue;

        // Only act if shape actually moved
        if (imageShape.x === origPos.x && imageShape.y === origPos.y) continue;

        const imageBounds = editor.getShapePageBounds(shapeId);
        if (!imageBounds) continue;

        // Find the first widget shape the image overlaps with
        const widgetShapes = editor
          .getCurrentPageShapes()
          .filter((s) => (s as any).type === "custom-widget");

        for (const ws of widgetShapes) {
          const wb = editor.getShapePageBounds(ws.id);
          if (!wb || !imageBounds.collides(wb)) continue;

          const asset = editor.getAsset((imageShape.props as any).assetId);
          if (!asset) break;

          // Copy image into widget (prefer originalSrc from meta, fallback to display src)
          const originalSrc = (asset.meta as any)?.originalSrc || (asset.props as any).src;
          const isLeft = imageBounds.center.x < wb.x + wb.w / 2;
          const imageKey = isLeft ? "personImage" : "garmentImage";
          const originalKey = isLeft ? "personOriginalImage" : "garmentOriginalImage";

          editor.updateShape({
            id: ws.id,
            type: "custom-widget",
            props: {
              widgetProps: {
                ...(ws.props as any).widgetProps,
                [imageKey]: (asset.props as any).src,
                [originalKey]: originalSrc,
              },
            },
          } as any);

          // Restore image to original position (copy behavior)
          editor.updateShape({
            id: shapeId,
            type: "image",
            x: origPos.x,
            y: origPos.y,
          } as any);
          break;
        }
      }
    };

    const handleDrop = async (e: DragEvent) => {
      // Widget drop from toolbar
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
        // Widget always stays at bottom layer so images can be dragged on top
        sendWidgetsToBack(editor);
        return;
      }

      // Image file drop
      const files = Array.from(e.dataTransfer?.files ?? []);
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) return;

      e.preventDefault();
      e.stopPropagation();

      const point = editor.screenToPage({ x: e.clientX, y: e.clientY });

      // Check if drop landed on a widget → write image directly into it
      const widgetShapes = editor
        .getCurrentPageShapes()
        .filter((s) => (s as any).type === "custom-widget");

      let targetWidget = null;
      for (const ws of widgetShapes) {
        const wb = editor.getShapePageBounds(ws.id);
        if (wb && point.x >= wb.x && point.x <= wb.x + wb.w && point.y >= wb.y && point.y <= wb.y + wb.h) {
          targetWidget = ws;
          break;
        }
      }

      if (targetWidget) {
        // Drop on widget: store both original and thumbnail
        const [thumbnail, original] = await Promise.all([
          resizeImage(images[0]),
          readFileAsDataUrl(images[0]),
        ]);
        
        const wb = editor.getShapePageBounds(targetWidget.id);
        const isLeft = wb ? (point.x < wb.x + wb.w / 2) : true;
        const imageKey = isLeft ? "personImage" : "garmentImage";
        const originalKey = isLeft ? "personOriginalImage" : "garmentOriginalImage";

        editor.updateShape({
          id: targetWidget.id,
          type: "custom-widget",
          props: {
            widgetProps: {
              ...(targetWidget.props as any).widgetProps,
              [imageKey]: thumbnail,
              [originalKey]: original,
            },
          },
        } as any);

        // Remaining images (if multiple) → create canvas shapes nearby
        if (images.length > 1) {
          const rest = images.slice(1);
          const results = await Promise.all(rest.map(async (f) => ({
            thumbnail: await resizeImage(f),
            original: await readFileAsDataUrl(f),
          })));
          const offset = (targetWidget.props as any).w + GRID_GAP;
          const positions = gridPositions(results.length, point.x + offset, point.y);
          const assets = results.map((r, i) => ({
            id: AssetRecordType.createId(),
            typeName: "asset" as const,
            type: "image" as const,
            meta: { originalSrc: r.original },
            props: {
              name: rest[i].name, src: r.thumbnail, w: IMG_W, h: IMG_H,
              fileSize: rest[i].size, mimeType: rest[i].type, isAnimated: false,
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
          sendWidgetsToBack(editor);
        }
        return;
      }

      // Drop on empty canvas: resize and grid-arrange
      const results = await Promise.all(images.map(async (f) => ({
        thumbnail: await resizeImage(f),
        original: await readFileAsDataUrl(f),
      })));
      const positions = gridPositions(results.length, point.x, point.y);

      const assets = results.map((r, i) => ({
        id: AssetRecordType.createId(),
        typeName: "asset" as const,
        type: "image" as const,
        meta: { originalSrc: r.original },
        props: {
          name: images[i].name,
          src: r.thumbnail,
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
      sendWidgetsToBack(editor);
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

    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("drop", handleDrop, { capture: true });
    window.addEventListener("dragover", handleDragOver, { capture: true });
    return () => {
      unsub();
      window.removeEventListener("pointerup", handlePointerUp);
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
          // 设置默认缩放为 75%
          editor.setCamera({ x: 0, y: 0, z: 0.75 });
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

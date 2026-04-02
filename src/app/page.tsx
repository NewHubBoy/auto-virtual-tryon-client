"use client";

import { Tldraw, useEditor, createShapeId, AssetRecordType, type TLShapeId, serializeTldrawJson, parseTldrawJsonFile } from "tldraw";
import "tldraw/tldraw.css";
import { useEffect, useRef } from "react";
import { UiOverlay } from "@/components/ui-overlay";
import { LeftToolbar } from "@/components/left-toolbar";
import { WidgetShapeUtil } from "@/components/widgets/widget-shape";
import { WIDGET_REGISTRY } from "@/components/widgets/registry";
import * as api from "@/lib/api";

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
    // Snapshot all image positions on pointerdown (before any drag begins)
    const handlePointerDown = () => {
      originals.current.clear();
      const allShapes = editor.getCurrentPageShapes();
      for (const shape of allShapes) {
        if (shape.type === "image") {
          originals.current.set(shape.id as string, { x: shape.x, y: shape.y });
        }
      }
    };

    // On pointer up after drag, check if images were dropped onto a widget
    const handlePointerUp = (e: PointerEvent) => {
      const snapshot = originals.current;
      if (snapshot.size === 0) return;

      // If the selection includes non-image shapes (e.g. widget, geo),
      // this is a group move — skip drop-to-widget logic entirely
      const selectedShapes = editor.getSelectedShapes();
      const hasNonImage = selectedShapes.some((s) => s.type !== "image");
      if (hasNonImage) {
        originals.current.clear();
        return;
      }

      // Use mouse position to determine which column — consistent for ALL images
      const pointerPage = editor.screenToPage({ x: e.clientX, y: e.clientY });

      // Collect all moved image shapes
      const movedImages: { shapeId: TLShapeId; origPos: { x: number; y: number }; src: string; originalSrc: string }[] = [];
      for (const [imageId, origPos] of snapshot.entries()) {
        const shapeId = imageId as unknown as TLShapeId;
        const imageShape = editor.getShape(shapeId);
        if (!imageShape || imageShape.type !== "image") continue;
        if (imageShape.x === origPos.x && imageShape.y === origPos.y) continue;

        const imageBounds = editor.getShapePageBounds(shapeId);
        if (!imageBounds) continue;

        const asset = editor.getAsset((imageShape.props as any).assetId);
        if (!asset) continue;

        movedImages.push({
          shapeId,
          origPos,
          src: (asset.props as any).src,
          originalSrc: (asset.meta as any)?.originalSrc || (asset.props as any).src,
        });
      }

      if (movedImages.length === 0) {
        originals.current.clear();
        return;
      }

      // Find the widget under the mouse pointer
      const widgetShapes = editor
        .getCurrentPageShapes()
        .filter((s) => (s as any).type === "custom-widget");

      let targetWidget = null;
      let targetBounds = null;
      for (const ws of widgetShapes) {
        const wb = editor.getShapePageBounds(ws.id);
        if (wb && pointerPage.x >= wb.x && pointerPage.x <= wb.x + wb.w && pointerPage.y >= wb.y && pointerPage.y <= wb.y + wb.h) {
          targetWidget = ws;
          targetBounds = wb;
          break;
        }
      }

      if (targetWidget && targetBounds) {
        // Determine column ONCE based on mouse position
        const isLeft = pointerPage.x < targetBounds.x + targetBounds.w / 2;
        const wp = (targetWidget.props as any).widgetProps || {};

        // Batch-append all images to the same column
        const newSrcs = movedImages.map(m => m.src);
        const newOrigs = movedImages.map(m => m.originalSrc);

        // Resolve drop prop names from the widget's registry config
        const widgetId = (targetWidget.props as any).widgetId;
        const registry = WIDGET_REGISTRY[widgetId];
        const dp = registry?.dropProps;
        if (!dp) { originals.current.clear(); return; }

        const side = isLeft ? dp.left : dp.right;
        const imgs = [...(wp[side.images] || []), ...newSrcs];
        const origs = [...(wp[side.originals] || []), ...newOrigs];
        editor.updateShape({ id: targetWidget.id, type: "custom-widget", props: { widgetProps: { ...wp, [side.images]: imgs, [side.originals]: origs } } } as any);
        for (const m of movedImages) {
          editor.updateShape({ id: m.shapeId, type: "image", x: m.origPos.x, y: m.origPos.y } as any);
        }
      }

      // Clear snapshot
      originals.current.clear();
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
        // Drop on widget: append all images to the relevant column
        const wb = editor.getShapePageBounds(targetWidget.id);
        const isLeft = wb ? (point.x < wb.x + wb.w / 2) : true;
        const wp = (targetWidget.props as any).widgetProps || {};

        // Resolve drop prop names from the widget's registry config
        const widgetId = (targetWidget.props as any).widgetId;
        const registry = WIDGET_REGISTRY[widgetId];
        const dp = registry?.dropProps;
        if (!dp) return;

        // Process all dropped images
        const processed = await Promise.all(images.map(async (f) => ({
          thumbnail: await resizeImage(f),
          original: await readFileAsDataUrl(f),
        })));

        const side = isLeft ? dp.left : dp.right;
        const imgs = [...(wp[side.images] || []), ...processed.map(r => r.thumbnail)];
        const origs = [...(wp[side.originals] || []), ...processed.map(r => r.original)];
        editor.updateShape({ id: targetWidget.id, type: "custom-widget", props: { widgetProps: { ...wp, [side.images]: imgs, [side.originals]: origs } } } as any);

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

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("drop", handleDrop, { capture: true });
    window.addEventListener("dragover", handleDragOver, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("drop", handleDrop, { capture: true });
      window.removeEventListener("dragover", handleDragOver, { capture: true });
    };
  }, [editor]);

  return null;
}

/** Handles save/load events dispatched from UiOverlay (which lives outside Tldraw) */
function CanvasPersistence() {
  const editor = useEditor();

  useEffect(() => {
    const handleSave = async (e: Event) => {
      const { projectId, name } = (e as CustomEvent).detail;
      try {
        const json = await serializeTldrawJson(editor);
        let result;
        if (projectId) {
          result = await api.updateProject(projectId, { data: json });
        } else {
          result = await api.createProject(name || "Untitled", json);
        }
        window.dispatchEvent(
          new CustomEvent("canvas-save-result", { detail: { id: result.id } })
        );
      } catch (err: any) {
        window.dispatchEvent(
          new CustomEvent("canvas-save-result", {
            detail: { error: err.message || "Save failed" },
          })
        );
      }
    };

    const handleLoad = (e: Event) => {
      const { data } = (e as CustomEvent).detail;
      try {
        const result = parseTldrawJsonFile({
          json: data,
          schema: editor.store.schema,
        });
        if (result.ok) {
          const snapshot = result.value.getStoreSnapshot();
          editor.loadSnapshot(snapshot);
        }
      } catch {
        // silently ignore parse errors
      }
    };

    window.addEventListener("canvas-save", handleSave);
    window.addEventListener("canvas-load", handleLoad);
    return () => {
      window.removeEventListener("canvas-save", handleSave);
      window.removeEventListener("canvas-load", handleLoad);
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
        <CanvasPersistence />
      </Tldraw>

      {/* Our custom shadcn/ui overlay */}
      <UiOverlay />
    </div>
  );
}

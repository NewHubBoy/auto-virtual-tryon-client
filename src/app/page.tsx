"use client";

import { Tldraw, useEditor } from "tldraw";
import "tldraw/tldraw.css";
import { useEffect } from "react";
import { UiOverlay } from "@/components/ui-overlay";
import { LeftToolbar } from "@/components/left-toolbar";
import { WidgetShapeUtil } from "@/components/widgets/widget-shape";
import { WIDGET_REGISTRY } from "@/components/widgets/registry";

const customShapeUtils = [WidgetShapeUtil];

function DropZoneHandler() {
  const editor = useEditor();

  useEffect(() => {
    const handleDrop = (e: DragEvent) => {
      // 检查是否是我们从左侧拖出来的自定义组件组
      if (e.dataTransfer?.types.includes("application/tldraw-custom-widget")) {
        e.preventDefault();
        e.stopPropagation(); // 防止传递给 tldraw 底层再次触发别的操作
        
        const widgetId = e.dataTransfer.getData("application/tldraw-custom-widget");
        const widget = WIDGET_REGISTRY[widgetId];
        if (!widget) return;
        
        // 将屏幕坐标转换到画板缩放和平移后的内部坐标
        const point = editor.screenToPage({ x: e.clientX, y: e.clientY });
        
        // 创建控件实例并按注册信息设置默认属性
        editor.createShape({
          type: "custom-widget",
          x: point.x - widget.defaultSize.w / 2, // 居中
          y: point.y - widget.defaultSize.h / 2, 
          props: { 
            w: widget.defaultSize.w,
            h: widget.defaultSize.h,
            widgetId,
            widgetProps: widget.defaultWidgetProps || {}
          },
        } as any);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("application/tldraw-custom-widget")) {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "copy";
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

import { type ReactNode } from "react";
import { type IWidgetShape } from "./widget-shape";
import { VirtualTryOnWidget } from "./virtual-tryon";
import { Layers, Shirt } from "lucide-react";

export interface WidgetDefinition {
  id: string;             // 唯一 ID
  toolbarIcon: ReactNode; // 工具栏中显示的图标
  label: string;          // 工具栏中鼠标悬停时显示的文字
  defaultSize: { w: number; h: number }; // 拖拽到画板时的默认大小
  // 传给 shape 的默认业务参数（初始状态）
  defaultWidgetProps?: Record<string, any>;
  // 渲染主体：接收 tldraw 形状信息，返回 React 节点
  Content: (props: { shape: IWidgetShape }) => ReactNode;
}

export const WIDGET_REGISTRY: Record<string, WidgetDefinition> = {
  "virtual-tryon": {
    id: "virtual-tryon",
    toolbarIcon: "✨",
    label: "AI Virtual Try-On",
    defaultSize: { w: 390, h: 236 },
    defaultWidgetProps: {
      personImages: [],
      garmentImages: [],
      personOriginalImages: [],
      garmentOriginalImages: [],
      buttonText: "Try On",
    },
    Content: VirtualTryOnWidget,
  },
  "wardrobe-example": {
    id: "wardrobe-example",
    toolbarIcon: <Shirt className="w-5 h-5" />,
    label: "My Wardrobe",
    defaultSize: { w: 250, h: 500 },
    Content: () => (
      <div className="w-full h-full bg-background border border-border shadow-2xl rounded-xl p-4 flex flex-col items-center justify-center">
        <Shirt className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground text-sm font-medium">Wardrobe Empty</p>
      </div>
    )
  },
  "layers-example": {
    id: "layers-example",
    toolbarIcon: <Layers className="w-5 h-5" />,
    label: "Layers Manager",
    defaultSize: { w: 280, h: 400 },
    Content: () => (
      <div className="w-full h-full bg-background border border-border shadow-2xl rounded-xl p-4 flex flex-col">
        <h3 className="font-semibold text-sm mb-4">Layers</h3>
        <div className="flex-1 border-t border-dashed border-border pt-4 flex items-center justify-center text-xs text-muted-foreground">
          No layers available
        </div>
      </div>
    )
  }
};

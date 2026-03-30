"use client";

import { BaseBoxShapeUtil, HTMLContainer, TLBaseShape } from "tldraw";
import { WIDGET_REGISTRY } from "./registry";

export type IWidgetShape = TLBaseShape<
  "custom-widget",
  {
    w: number;
    h: number;
    widgetId: string;
    widgetProps: Record<string, any>;
  }
>;

export class WidgetShapeUtil extends BaseBoxShapeUtil<any> {
  static override type = "custom-widget" as const;

  override getDefaultProps(): IWidgetShape["props"] {
    return {
      w: 300,
      h: 400,
      widgetId: "virtual-tryon",
      widgetProps: {},
    };
  }

  override component(shape: IWidgetShape) {
    const config = WIDGET_REGISTRY[shape.props.widgetId];
    if (!config) {
      return (
        <HTMLContainer id={shape.id}>
          <div className="w-full h-full bg-red-50 border border-red-500 rounded-lg flex items-center justify-center p-4">
            <span className="text-red-500 font-bold text-sm text-center">
              Widget "{shape.props.widgetId}" Not Found
            </span>
          </div>
        </HTMLContainer>
      );
    }

    const Content = config.Content;

    return (
      <HTMLContainer id={shape.id}>
        {/* tldraw 推荐使用 pointer-events-none 让底层接管拖拽，
            组件内部交互需自行添加 pointer-events-auto */}
        <div className="w-full h-full pointer-events-none">
          {/* 这里直接挂载业务组件 (无需外壳) */}
          <Content shape={shape} />
        </div>
      </HTMLContainer>
    );
  }

  override indicator(shape: IWidgetShape) {
    return <rect width={shape.props.w} height={shape.props.h} />;
  }
}

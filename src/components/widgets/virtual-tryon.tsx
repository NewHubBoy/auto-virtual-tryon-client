"use client";

import { useEditor } from "tldraw";
import { type IWidgetShape } from "./widget-shape";

export function VirtualTryOnWidget({ shape }: { shape: IWidgetShape }) {
  const editor = useEditor();

  const updateProp = (key: string, value: string) => {
    editor.updateShape({
      id: shape.id,
      type: "custom-widget",
      props: {
        ...shape.props,
        widgetProps: {
          ...shape.props.widgetProps,
          [key]: value,
        },
      },
    } as any);
  };

  const p = shape.props.widgetProps || {};
  const hasImage = !!p.imageUrl;

  return (
    <div className="flex flex-col w-full h-full bg-background border border-border shadow-2xl overflow-hidden rounded-xl">
      {/* Header */}
      <div className="h-12 border-b border-border bg-muted/50 flex items-center px-4 font-semibold text-sm shadow-sm gap-2">
        <span className="text-xl select-none">{p.iconContent !== undefined ? p.iconContent : "✨"}</span>
        <span className="flex-1 truncate select-none">{p.title !== undefined ? p.title : "AI Virtual Try-On"}</span>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 flex flex-col items-center justify-center text-muted-foreground text-sm gap-3">
        <input
          className="font-medium bg-transparent outline-none text-center pointer-events-auto focus:ring-1 focus:ring-primary rounded px-2 w-full"
          value={p.textContent !== undefined ? p.textContent : "Drag an outfit here"}
          onChange={(e) => updateProp("textContent", e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
          placeholder="Description..."
        />

        {hasImage ? (
          <div className="flex-1 w-full relative rounded-xl overflow-hidden bg-muted/20 border border-border">
            <img
              src={p.imageUrl}
              alt="Outfit"
              className="w-full h-full object-contain pointer-events-none select-none"
            />
            <button
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-background/80 border border-border flex items-center justify-center text-muted-foreground hover:text-destructive pointer-events-auto transition-colors"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => updateProp("imageUrl", "")}
            >
              ×
            </button>
          </div>
        ) : (
          <div className="flex-1 w-full border-2 border-dashed border-muted-foreground/30 rounded-xl flex flex-col items-center justify-center text-xs gap-2 bg-muted/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></svg>
            Drop Image Here
          </div>
        )}

        <div className="w-full px-2">
          <input
            className="w-full text-center truncate bg-primary text-primary-foreground h-9 rounded-md pointer-events-auto text-sm font-medium hover:bg-primary/90 transition-colors outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary cursor-text"
            value={p.buttonText !== undefined ? p.buttonText : "Generate Outfit"}
            onChange={(e) => updateProp("buttonText", e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            placeholder="Button Text..."
          />
        </div>
      </div>
    </div>
  );
}

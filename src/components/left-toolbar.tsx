"use client";

import { useEditor, useValue, GeoShapeGeoStyle } from "tldraw";
import { Button } from "@/components/ui/button";
import { 
  MousePointer2, 
  Pencil, 
  Eraser, 
  Square,
  Circle,
  Type
} from "lucide-react";
import { WIDGET_REGISTRY } from "./widgets/registry";
import { cn } from "@/lib/utils";

const TOOLS = [
  { id: "select", icon: MousePointer2, label: "Select" },
  { id: "draw", icon: Pencil, label: "Draw" },
  { id: "eraser", icon: Eraser, label: "Eraser" },
  { id: "rectangle", icon: Square, label: "Rectangle" },
  { id: "ellipse", icon: Circle, label: "Ellipse" },
  { id: "text", icon: Type, label: "Text" },
] as const;

export function LeftToolbar() {
  const editor = useEditor();
  const currentTool = useValue("currentTool", () => editor.getCurrentToolId(), [editor]);
  const currentGeo = useValue("geoStyle", () => editor.getStyleForNextShape(GeoShapeGeoStyle), [editor]);

  return (
    <div className="absolute left-4 top-1/2 -translate-y-1/2 z-[500] pointer-events-auto flex flex-col gap-2 p-1.5 bg-background/80 backdrop-blur-md border border-border rounded-xl shadow-md">
      {TOOLS.map((tool) => {
        const isGeoShape = tool.id === "rectangle" || tool.id === "ellipse";
        const isActive = isGeoShape 
          ? (currentTool === "geo" && currentGeo === tool.id)
          : (currentTool === tool.id || currentTool.startsWith(tool.id + "."));
          
        return (
          <Button
            key={tool.id}
            variant={isActive ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "w-10 h-10 rounded-lg transition-all",
              isActive && "bg-primary/10 text-primary hover:bg-primary/20"
            )}
            onClick={() => {
              if (isGeoShape) {
                editor.setCurrentTool("geo");
                editor.setStyleForNextShapes(GeoShapeGeoStyle, tool.id);
              } else {
                editor.setCurrentTool(tool.id);
              }
            }}
            title={tool.label}
          >
            <tool.icon className="w-5 h-5" />
            <span className="sr-only">{tool.label}</span>
          </Button>
        );
      })}
      
      <div className="w-8 h-px bg-border mx-auto my-1" />
      
      {Object.values(WIDGET_REGISTRY).map((widget) => (
        <Button
          key={widget.id}
          variant="ghost"
          size="icon"
          className="w-10 h-10 rounded-lg transition-all cursor-grab active:cursor-grabbing hover:bg-accent text-foreground"
          draggable
          title={widget.label}
          onDragStart={(e) => {
            e.dataTransfer.setData("application/tldraw-custom-widget", widget.id);
            e.dataTransfer.effectAllowed = "copy";
          }}
        >
          {typeof widget.toolbarIcon === "string" ? (
            <span className="text-lg leading-none flex items-center justify-center">{widget.toolbarIcon}</span>
          ) : (
            widget.toolbarIcon
          )}
          <span className="sr-only">{widget.label}</span>
        </Button>
      ))}
    </div>
  );
}

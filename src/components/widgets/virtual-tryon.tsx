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

  return (
    <div className="flex flex-col w-full h-full bg-white/80 dark:bg-black/80 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] ring-1 ring-black/5 dark:ring-white/10 overflow-hidden pointer-events-auto transition-shadow hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
      
      {/* Dual Image Slots Area */}
      <div className="flex-1 flex items-center justify-center p-2.5 gap-2.5">
        <ImageSlot 
          label="Model" 
          image={p.personImage} 
          onClear={() => updateProp('personImage', '')} 
        />
        <ImageSlot 
          label="Garment" 
          image={p.garmentImage} 
          onClear={() => updateProp('garmentImage', '')} 
        />
      </div>

      {/* Footer / Minimal Action Button */}
      <div className="px-2.5 pb-2.5 pt-0.5">
        <button 
          onPointerDown={(e) => e.stopPropagation()}
          className="w-full py-2.5 rounded-xl border border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] text-foreground text-xs font-semibold shadow-sm active:scale-[0.98] transition-all hover:bg-black/5 dark:hover:bg-white/5 outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20 flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70"><path d="m2 8 2 2-2 2 2 2-2 2"/><path d="M22 8l-2 2 2 2-2 2 2 2"/><path d="M12 2v20"/><path d="m14 18-2 2-2-2"/><path d="m14 6-2-2-2 2"/></svg>
          {p.buttonText || "Try On"}
        </button>
      </div>

    </div>
  );
}

function ImageSlot({ label, image, onClear }: { label: string; image: string; onClear: () => void }) {
  if (image) {
    return (
      <div className="flex-1 aspect-[9/16] relative rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 group">
        <img 
          src={image} 
          alt={label} 
          className="w-full h-full object-cover pointer-events-none select-none" 
        />
        <button 
          onPointerDown={(e) => e.stopPropagation()} 
          onClick={onClear} 
          title={`Remove ${label}`}
          className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-black/40 text-white text-[10px] opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-md hover:bg-black/60 active:scale-95"
        >
          ✕
        </button>
      </div>
    );
  }
  
  return (
    <div className="flex-1 aspect-[9/16] flex flex-col items-center justify-center rounded-xl border border-dashed border-black/15 dark:border-white/15 bg-transparent text-black/40 dark:text-white/40 text-xs uppercase tracking-widest font-semibold gap-2 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
       <svg className="w-5 h-5 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></svg>
       {label}
    </div>
  );
}

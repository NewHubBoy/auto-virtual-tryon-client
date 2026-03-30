"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Share2, Wand2 } from "lucide-react";

export function UiOverlay() {
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] pointer-events-auto flex items-center gap-2">
      <div className="bg-background/80 backdrop-blur-md border border-border rounded-full shadow-sm px-4 py-2 flex items-center gap-4">
        <span className="text-sm font-semibold whitespace-nowrap">🌟 AI Wardrobe Canvas</span>
        
        <div className="h-4 w-px bg-border" />
        
        <Button variant="ghost" size="sm" className="h-8 rounded-full px-3">
          <Wand2 className="w-4 h-4 mr-2" />
          Magic Try-On
        </Button>
        
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 rounded-full px-3")}>
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Share Canvas</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Copy Link</DropdownMenuItem>
            <DropdownMenuItem>Export as PNG</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

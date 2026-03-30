# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project Overview

An AI Virtual Try-On client built as an interactive infinite canvas. Users drag-and-drop custom business widgets onto a tldraw-powered whiteboard workspace to manage try-on tasks, clothing assets, and generation records.

## Commands

- `npm run dev` — Start dev server (Next.js on port 3000)
- `npm run build` — Production build
- `npm run lint` — ESLint check
- No test framework is configured

## Architecture

**Single-page canvas app** — the entire UI lives in one tldraw canvas (`src/app/page.tsx`). There is no traditional page routing.

### Tldraw + Custom Widget System

The core pattern is a **widget registry** that bridges tldraw's shape system with React business components:

1. **`WidgetShapeUtil`** (`src/components/widgets/widget-shape.tsx`) — extends `BaseBoxShapeUtil` to create a generic `custom-widget` shape type. It renders React components inside tldraw's `HTMLContainer`.

2. **`WIDGET_REGISTRY`** (`src/components/widgets/registry.tsx`) — maps widget IDs to `WidgetDefinition` objects containing: icon, label, default size, default props, and a `Content` React component.

3. **Widget components** (e.g., `virtual-tryon.tsx`) — receive the tldraw shape and use `editor.updateShape()` to persist prop changes back to the canvas state.

### Drag-and-Drop from Toolbar

- `LeftToolbar` renders built-in tldraw tools + all registered widgets below a divider
- Widget buttons are HTML-draggable, setting `application/tldraw-custom-widget` data
- `DropZoneHandler` in `page.tsx` listens on `window` (capture phase) to intercept drops, converts screen coords to page coords via `editor.screenToPage()`, and creates shape instances from registry defaults

### Pointer Events

tldraw requires `pointer-events-none` on the widget wrapper. Interactive elements inside widgets must explicitly set `pointer-events-auto` and call `e.stopPropagation()` on `onPointerDown` to prevent tldraw from stealing the event.

### UI Overlay

Two overlay layers sit on top of the tldraw canvas at `z-[500]`:
- **`UiOverlay`** — top-center floating bar (branding + actions)
- **`LeftToolbar`** — left-side tool palette (rendered inside `<Tldraw>` children to access editor context)

## Tech Stack

- **Next.js 16.2** (App Router) with React 19 — read `node_modules/next/dist/docs/` before using any Next.js API
- **tldraw 4.x** — canvas engine; all custom shapes go through `WidgetShapeUtil`
- **shadcn/ui (base-nova style)** with Tailwind CSS 4 — UI components in `src/components/ui/`
- **lucide-react** — icons
- Path alias: `@/*` maps to `./src/*`

## Adding a New Widget

1. Create a component in `src/components/widgets/` that accepts `{ shape: IWidgetShape }`
2. Register it in `WIDGET_REGISTRY` with a unique id, icon, label, default size, and optional `defaultWidgetProps`
3. It automatically appears in the left toolbar and becomes draggable onto the canvas

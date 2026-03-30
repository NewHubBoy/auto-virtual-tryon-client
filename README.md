# Auto Virtual Try-On Client

这是一个基于交互式无限画板的 AI 虚拟试衣间（Virtual Try-On）前端客户端。本项目允许用户在一个自由拖拽、缩放的工作区中管理他们的试衣任务、服装素材和生成记录。

## 🛠 技术栈与核心开源库

本项目基于现代 Web 技术栈构建，并深度融合了以下优秀的开源项目：

- **[Next.js](https://nextjs.org/) (App Router)**: 作为底层的 React 框架，提供稳健的路由和渲染机制。
- **[Tldraw](https://tldraw.dev/)**: 核心画布引擎。本项目使用 tldraw 构建了整个无限拓展的工作区视图，充分利用了其优秀的缩放、平移和高性能图形渲染能力。
- **[Tailwind CSS](https://tailwindcss.com/)**: 用于快速和灵活的原子级样式构建。
- **[shadcn/ui](https://ui.shadcn.com/)**: 提供了一套设计优美、可完全定制的无头 UI 组件基础（如 Button, Tooltip, Dialog 等），并搭配了 `lucide-react` 作为图标库。

## ✨ 核心特性与自定义组件

为了打破传统的表单式页面体验，本项目借助 Tldraw 的白板特性进行二次开发，将“业务级功能”包装成了可在画布上自由组合的**自定义形状组件 (Custom Shape Widgets)**。

### 1. 自定义画板组件引擎 (Widget Registry)
通过继承 Tldraw 的 `BaseBoxShapeUtil`，我们开发了一套通用的组件注入方案：
- **`WidgetShapeUtil`** (`src/components/widgets/widget-shape.tsx`): 负责桥接 Tldraw 渲染管线与 React 业务组件，处理缩放、位置更新和 DOM 挂载。
- **`WIDGET_REGISTRY`** (`src/components/widgets/registry.tsx`): 全局组件注册表，用于集中管理不同的业务卡片组件。

### 2. 虚拟试衣组件 (Virtual Try-On Widget)
在画布中可以自由放置的**“AI Virtual Try-On”**核心卡片（`src/components/widgets/virtual-tryon.tsx`）：
- 包含顶部的可自定义标题（图标与文字）。
- 中部带有一个支持虚线边框的拖拽图片上传区域 (Drop Zone)。
- 底部带有生成按钮，完全融于白板的操作流中。
- 此组件不再是静态网页的一角，而是一个可以在画板上任意移动、对齐的物理节点。

### 3. 可拖拽左侧工具栏 (Left Toolbar)
针对传统的绘图工具栏（选择、画笔、矩形、文字等）进行了现代化 UI 重构（`src/components/left-toolbar.tsx`）：
- **工具切换**: 完美集成了 tldraw 的自带绘画和选取工具。
- **拖拽生成**: 支持从工具栏下方将其中的**自定义业务组件（如上述的虚拟试衣节点）直接拖放（Drag & Drop）**到右侧画布中的指定位置。

### 4. 智能对齐与网格体验
- 我们在画布挂载时默认启用了 **Grid Mode（网格模式）** 和 **Snap Mode（智能对象吸附）**。
- 使得用户在排列各种试衣卡片、参考图或文本面板时，能够享受如同原生设计软件般“靠近即自动吸附”的丝滑排版体验，配合快捷键（`Command/Ctrl`）也能实现自由微调。

## 🚀 本地运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可开始体验这个充满自由度的交互式试衣工作区！

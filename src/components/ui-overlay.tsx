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
import { Share2, Wand2, Save, FolderOpen, LogIn, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import * as api from "@/lib/api";

export function UiOverlay() {
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] pointer-events-auto flex items-center gap-2">
      <div className="bg-background/80 backdrop-blur-md border border-border rounded-full shadow-sm px-4 py-2 flex items-center gap-4">
        <span className="text-sm font-semibold whitespace-nowrap">
          🌟 AI Wardrobe Canvas
        </span>

        <div className="h-4 w-px bg-border" />

        <SaveButton />
        <LoadButton />

        <div className="h-4 w-px bg-border" />

        <Button variant="ghost" size="sm" className="h-8 rounded-full px-3">
          <Wand2 className="w-4 h-4 mr-2" />
          Magic Try-On
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-8 rounded-full px-3"
            )}
          >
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

        <div className="h-4 w-px bg-border" />

        <AuthButton />
      </div>
    </div>
  );
}

function SaveButton() {
  const [saving, setSaving] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const { id, error } = (e as CustomEvent).detail;
      if (error) {
        alert(error);
      } else if (id) {
        setProjectId(id);
      }
      setSaving(false);
    };
    window.addEventListener("canvas-save-result", handler);
    return () => window.removeEventListener("canvas-save-result", handler);
  }, []);

  const onClick = () => {
    if (!api.getToken()) {
      alert("Please log in first");
      return;
    }
    setSaving(true);
    const name = projectId
      ? undefined
      : `Canvas ${new Date().toLocaleString()}`;
    window.dispatchEvent(
      new CustomEvent("canvas-save", { detail: { projectId, name } })
    );
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 rounded-full px-3"
      onClick={onClick}
      disabled={saving}
    >
      <Save className="w-4 h-4 mr-2" />
      {saving ? "Saving..." : projectId ? "Save" : "Save As"}
    </Button>
  );
}

function LoadButton() {
  const [open, setOpen] = useState(false);
  const [projects, setProjects] = useState<api.ProjectListItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (!api.getToken()) return;
    setLoading(true);
    api
      .listProjects()
      .then(setProjects)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  const handleLoad = async (id: string) => {
    try {
      const project = await api.getProject(id);
      window.dispatchEvent(
        new CustomEvent("canvas-load", { detail: { data: project.data } })
      );
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Load failed");
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-8 rounded-full px-3"
        onClick={() => setOpen(true)}
      >
        <FolderOpen className="w-4 h-4 mr-2" />
        Load
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/10 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-popover rounded-xl shadow-lg ring-1 ring-foreground/10 p-4 w-80 max-h-80 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold mb-3">Load Project</h3>
            <div className="flex-1 overflow-y-auto -mx-1 px-1">
              {loading ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Loading...
                </p>
              ) : projects.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No saved projects
                </p>
              ) : (
                projects.map((p) => (
                  <button
                    key={p.id}
                    className="w-full text-left rounded-lg px-3 py-2 hover:bg-accent/50 transition-colors text-sm"
                    onClick={() => handleLoad(p.id)}
                  >
                    {p.name}
                    <span className="block text-xs text-muted-foreground">
                      {new Date(p.updatedAt).toLocaleString()}
                    </span>
                  </button>
                ))
              )}
            </div>
            <button
              className="mt-3 text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function AuthButton() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoggedIn(!!api.getToken());
  }, []);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (mode === "register") {
        await api.register(email, password, name || undefined);
      } else {
        await api.login(email, password);
      }
      setLoggedIn(true);
      setShowForm(false);
      setEmail("");
      setPassword("");
      setName("");
    } catch (err: any) {
      alert(err.message || "Auth failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    setLoggedIn(false);
  };

  if (loggedIn) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-8 rounded-full px-3"
        onClick={handleLogout}
      >
        <LogOut className="w-4 h-4 mr-2" />
        Logout
      </Button>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-8 rounded-full px-3"
        onClick={() => {
          setMode("login");
          setShowForm(true);
        }}
      >
        <LogIn className="w-4 h-4 mr-2" />
        Login
      </Button>

      {showForm && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/10 backdrop-blur-xs"
          onClick={() => setShowForm(false)}
        >
          <div
            className="bg-popover rounded-xl shadow-lg ring-1 ring-foreground/10 p-5 w-80 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-sm font-semibold">
                {mode === "login" ? "Login" : "Register"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {mode === "login"
                  ? "Sign in to save and load your canvas projects."
                  : "Create an account to save your work."}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <input
                className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              />
              {mode === "register" && (
                <input
                  className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Name (optional)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
            </div>
            <div className="flex items-center justify-between">
              <button
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                onClick={() =>
                  setMode(mode === "login" ? "register" : "login")
                }
              >
                {mode === "login"
                  ? "Need an account?"
                  : "Already have an account?"}
              </button>
              <Button onClick={handleSubmit} disabled={submitting} size="sm">
                {submitting ? "..." : mode === "login" ? "Login" : "Register"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

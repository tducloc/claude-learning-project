"use client";

import { Loader2 } from "lucide-react";
import type { ToolInvocation } from "ai";

interface ToolInvocationBadgeProps {
  toolInvocation: ToolInvocation;
}

function getLabel(toolInvocation: ToolInvocation): string {
  const args = toolInvocation.args as Record<string, unknown>;
  const command = args?.command as string | undefined;
  const path = args?.path as string | undefined;
  const filename = path ? path.split("/").pop() : undefined;

  if (toolInvocation.toolName === "str_replace_editor") {
    if (command === "create") return filename ? `Creating ${filename}` : "Creating file";
    if (command === "str_replace" || command === "insert") return filename ? `Editing ${filename}` : "Editing file";
    if (command === "view") return filename ? `Reading ${filename}` : "Reading file";
  }

  if (toolInvocation.toolName === "file_manager") {
    const newPath = args?.new_path as string | undefined;
    const newFilename = newPath ? newPath.split("/").pop() : undefined;
    if (command === "rename") return filename && newFilename ? `Renaming ${filename} to ${newFilename}` : "Renaming file";
    if (command === "delete") return filename ? `Deleting ${filename}` : "Deleting file";
  }

  return toolInvocation.toolName;
}

export function ToolInvocationBadge({ toolInvocation }: ToolInvocationBadgeProps) {
  const done = toolInvocation.state === "result" && toolInvocation.result;
  const label = getLabel(toolInvocation);

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {done ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}

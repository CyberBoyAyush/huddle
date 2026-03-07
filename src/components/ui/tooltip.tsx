/**
 * Simple hover tooltip for providing context on icon buttons.
 * Pure CSS implementation — no JavaScript event handling needed.
 */

import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

interface TooltipProps {
  content: string;
  children: ReactNode;
  position?: "top" | "bottom";
  className?: string;
}

export function Tooltip({
  content,
  children,
  position = "top",
  className,
}: TooltipProps) {
  return (
    <div className={cn("relative group inline-flex", className)}>
      {children}
      <span
        className={cn(
          "absolute left-1/2 -translate-x-1/2 z-50",
          "px-2 py-1 text-xs font-medium whitespace-nowrap",
          "bg-text-primary text-text-inverse rounded-md",
          "opacity-0 scale-95 pointer-events-none",
          "group-hover:opacity-100 group-hover:scale-100",
          "transition-all duration-150",
          position === "top" && "bottom-full mb-2",
          position === "bottom" && "top-full mt-2",
        )}
        role="tooltip"
      >
        {content}
      </span>
    </div>
  );
}

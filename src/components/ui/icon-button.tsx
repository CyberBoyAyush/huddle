/**
 * Circular icon button for control bars and toolbars.
 * Used in the video call controls (mute, camera, leave, etc.)
 * with support for active/inactive visual states.
 */

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

type IconButtonVariant = "default" | "danger" | "active";
type IconButtonSize = "sm" | "md" | "lg";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  label: string;
}

const variantStyles: Record<IconButtonVariant, string> = {
  default:
    "bg-surface text-text-primary hover:bg-surface-hover border border-border",
  danger: "bg-danger text-text-inverse hover:bg-danger-hover",
  active:
    "bg-surface-active text-text-primary hover:bg-surface-hover border border-border-strong",
};

const sizeStyles: Record<IconButtonSize, string> = {
  sm: "h-9 w-9",
  md: "h-11 w-11",
  lg: "h-13 w-13",
};

const iconSizeStyles: Record<IconButtonSize, string> = {
  sm: "[&>svg]:h-4 [&>svg]:w-4",
  md: "[&>svg]:h-5 [&>svg]:w-5",
  lg: "[&>svg]:h-6 [&>svg]:w-6",
};

export function IconButton({
  icon,
  variant = "default",
  size = "md",
  label,
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center rounded-full",
        "transition-all duration-150 cursor-pointer",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        "shadow-sm",
        variantStyles[variant],
        sizeStyles[size],
        iconSizeStyles[size],
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
}

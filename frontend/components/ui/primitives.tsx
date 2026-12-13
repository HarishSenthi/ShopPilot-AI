import type { ButtonHTMLAttributes, ComponentProps, HTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] transition-colors dark:border-[#2C3B32] dark:bg-[#19251F]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border-b border-[#D9D7CC] px-5 py-4 dark:border-[#2C3B32]",
        className,
      )}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

type BadgeVariant =
  | "neutral"
  | "emerald"
  | "indigo"
  | "amber"
  | "red"
  | "navy"
  | "copper";

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral:
    "bg-[#F4F1E9] text-[#222923] border-[#D9D7CC] dark:bg-[#2C3B32]/60 dark:text-[#D9D7CC] dark:border-[#2C3B32]",
  emerald:
    "bg-[#527464]/12 text-[#295e43] border-[#527464]/25 dark:bg-[#527464]/20 dark:text-[#B9D4C5] dark:border-[#527464]/40",
  indigo:
    "bg-[#567C8B]/12 text-[#395e6e] border-[#567C8B]/25 dark:bg-[#567C8B]/20 dark:text-[#B3CBD4] dark:border-[#567C8B]/40",
  amber:
    "bg-[#A87835]/12 text-[#795017] border-[#A87835]/25 dark:bg-[#A87835]/20 dark:text-[#DFB985] dark:border-[#A87835]/40",
  red: "bg-[#B6504C]/12 text-[#923b36] border-[#B6504C]/25 dark:bg-[#B6504C]/20 dark:text-[#E59E9B] dark:border-[#B6504C]/40",
  navy: "bg-[#19251F] text-[#F4F1E9] border-[#2C3B32]",
  copper:
    "bg-[#B58B64]/14 text-[#875F3B] border-[#B58B64]/30 dark:bg-[#B58B64]/20 dark:text-[#DFBE9F] dark:border-[#B58B64]/40",
};

export function Badge({
  variant = "neutral",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium tracking-[0.03em]",
        BADGE_STYLES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "secondary" | "emerald" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[#19251F] text-[#FFFEFA] hover:bg-[#2C3B32] dark:bg-[#527464] dark:hover:bg-[#3D5D4E]",
  emerald:
    "bg-[#527464] text-[#FFFEFA] hover:bg-[#3D5D4E]",
  secondary:
    "bg-[#FFFEFA] text-[#222923] border border-[#D9D7CC] hover:bg-[#F4F1E9] dark:bg-[#19251F] dark:text-[#F4F1E9] dark:border-[#2C3B32] dark:hover:bg-[#2C3B32]",
  danger: "bg-[#B6504C] text-[#FFFEFA] hover:bg-[#993E3A]",
  ghost:
    "bg-transparent text-[#68736B] hover:bg-[#F4F1E9] hover:text-[#222923] dark:text-[#A6B2A9] dark:hover:bg-[#2C3B32] dark:hover:text-[#F4F1E9]",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-md",
  md: "h-10 px-4 text-sm rounded-lg",
  lg: "h-11 px-5 text-sm rounded-lg",
};

const buttonClass = "polished-control inline-flex items-center justify-center gap-2 font-medium disabled:pointer-events-none disabled:opacity-50 cursor-pointer";

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link {...props} className={cn(buttonClass, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)} />;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      disabled={disabled}
      className={cn(
        buttonClass,
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "motion-safe:animate-pulse rounded-lg bg-[#D9D7CC]/60 dark:bg-[#2C3B32]",
        className,
      )}
    />
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#B6504C]/35 bg-[#B6504C]/10 px-4 py-3 text-sm text-[#82322F] dark:border-[#B6504C]/50 dark:bg-[#B6504C]/15 dark:text-[#F0B7B5]">
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[#B6504C]" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#D9D7CC] bg-[#F4F1E9]/70 px-6 py-10 text-center dark:border-[#2C3B32] dark:bg-[#19251F]/50">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] dark:border-[#2C3B32] dark:bg-[#2C3B32]">
        <Inbox className="h-4 w-4 text-[#68736B]" />
      </div>
      <h3 className="text-sm font-semibold text-[#222923] dark:text-[#F4F1E9]">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-xs text-[#68736B] dark:text-[#A6B2A9]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

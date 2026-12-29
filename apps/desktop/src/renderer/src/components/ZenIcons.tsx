import type { ReactNode } from "react";

interface IconProps {
  className?: string;
}

function SvgFrame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      className={className ? `ico ${className}` : "ico"}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <path d="M3 8.5l3.2 3.2L13 4.5" />
    </SvgFrame>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <path d="M8 3v10" />
      <path d="M3 8h10" />
    </SvgFrame>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <path d="M4 4l8 8" />
      <path d="M12 4l-8 8" />
    </SvgFrame>
  );
}

export function DotsIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <circle cx="3.5" cy="8" r="1" />
      <circle cx="8" cy="8" r="1" />
      <circle cx="12.5" cy="8" r="1" />
    </SvgFrame>
  );
}

export function MinusIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <path d="M3.5 8h9" />
    </SvgFrame>
  );
}

export function SquareIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <rect x="3.5" y="3.5" width="9" height="9" rx="1" />
    </SvgFrame>
  );
}

export function RestoreIcon({ className }: IconProps) {
  return (
    <SvgFrame className={className}>
      <rect x="3" y="5" width="7.5" height="7.5" rx="1" />
      <path d="M5.5 5V3.5a1 1 0 0 1 1-1H12a1 1 0 0 1 1 1V9a1 1 0 0 1-1 1h-1.5" />
    </SvgFrame>
  );
}

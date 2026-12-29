import { cn } from "@/lib/utils"

interface IconProps {
  className?: string
}

function baseProps(className?: string) {
  return {
    className: cn("zen-ico", className),
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  }
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M3 8.5l3.2 3.2L13 4.5" />
    </svg>
  )
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M8 3v10" />
      <path d="M3 8h10" />
    </svg>
  )
}

export function XIcon({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 4l8 8" />
      <path d="M12 4l-8 8" />
    </svg>
  )
}

export function DotsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="3.5" cy="8" r="1" />
      <circle cx="8" cy="8" r="1" />
      <circle cx="12.5" cy="8" r="1" />
    </svg>
  )
}

export function BrandMark() {
  return (
    <div className="brand">
      <span className="brand-dot" aria-hidden="true">
        <CheckIcon className="zen-ico-xs" />
      </span>
      <span>MiniCheck</span>
    </div>
  )
}

"use client"

import { useEffect, useId, type ReactNode } from "react"
import { XIcon } from "@/components/zen-icons"

interface ZenDialogProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  splitFooter?: boolean
}

export function ZenDialog({
  open,
  title,
  onClose,
  children,
  footer,
  splitFooter = false,
}: ZenDialogProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="dialog">
        <div className="dialog-head">
          <h2 className="dialog-title" id={titleId}>
            {title}
          </h2>
          <button
            type="button"
            className="zen-btn more-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <XIcon className="zen-ico-sm" />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer ? (
          <div className={splitFooter ? "dialog-foot split" : "dialog-foot"}>
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}

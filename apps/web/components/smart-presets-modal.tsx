"use client"

import { useState } from "react"
import { SMART_PRESETS, type PresetRoutine } from "@minicheck/presets"
import { ZenDialog } from "@/components/zen-dialog"

interface SmartPresetsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onReplacePreset: (preset: PresetRoutine) => Promise<void>
  onAddPreset: (preset: PresetRoutine) => Promise<void>
}

export function SmartPresetsModal({
  open,
  onOpenChange,
  onReplacePreset,
  onAddPreset,
}: SmartPresetsModalProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const handleAction = async (
    action: "replace" | "add",
    preset: PresetRoutine
  ) => {
    setBusyKey(`${preset.id}-${action}`)
    try {
      if (action === "replace") {
        await onReplacePreset(preset)
      } else {
        await onAddPreset(preset)
      }
      onOpenChange(false)
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <ZenDialog
      open={open}
      title="Presets"
      onClose={() => onOpenChange(false)}
    >
      <div>
        {SMART_PRESETS.map((preset) => {
          const isBusy = busyKey !== null
          return (
            <div className="preset-row" key={preset.id}>
              <div className="preset-top">
                <span className="preset-name">{preset.name}</span>
                <div className="preset-btns">
                  <button
                    type="button"
                    className="zen-btn text-link"
                    disabled={isBusy}
                    onClick={() => void handleAction("replace", preset)}
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    className="zen-btn btn-quiet btn-quiet-sm"
                    disabled={isBusy}
                    onClick={() => void handleAction("add", preset)}
                  >
                    Add
                  </button>
                </div>
              </div>
              <p className="preset-items">
                {preset.items.map((item) => item.name).join(", ")}
              </p>
            </div>
          )
        })}
      </div>
    </ZenDialog>
  )
}

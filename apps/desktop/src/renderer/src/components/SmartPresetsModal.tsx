import { useState } from "react";
import { SMART_PRESETS, type PresetRoutine } from "@minicheck/presets";
import { CloseIcon } from "@/components/ZenIcons";

interface SmartPresetsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReplace: (preset: PresetRoutine) => Promise<void>;
  onAdd: (preset: PresetRoutine) => Promise<void>;
}

export function SmartPresetsModal({
  open,
  onOpenChange,
  onReplace,
  onAdd,
}: SmartPresetsModalProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  if (!open) return null;

  const runAction = async (
    key: string,
    fn: () => Promise<void>
  ) => {
    setBusyKey(key);
    try {
      await fn();
      onOpenChange(false);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="presets-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div className="dialog">
        <div className="dialog-head">
          <h2 className="dialog-title" id="presets-dialog-title">
            Presets
          </h2>
          <button
            type="button"
            className="more-btn"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
          >
            <CloseIcon className="ico-sm" />
          </button>
        </div>

        <div className="dialog-body">
          {SMART_PRESETS.map((preset) => {
            const isBusy = busyKey !== null;
            return (
              <div className="preset-row" key={preset.id}>
                <div className="preset-top">
                  <span className="preset-name">{preset.name}</span>
                  <div className="preset-btns">
                    <button
                      type="button"
                      className="text-link"
                      disabled={isBusy}
                      onClick={() =>
                        void runAction(`${preset.id}-replace`, () =>
                          onReplace(preset)
                        )
                      }
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="btn-quiet compact"
                      disabled={isBusy}
                      onClick={() =>
                        void runAction(`${preset.id}-add`, () => onAdd(preset))
                      }
                    >
                      Add
                    </button>
                  </div>
                </div>
                <p className="preset-items">
                  {preset.items.map((item) => item.name).join(", ")}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

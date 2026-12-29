import { useEffect, useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  MinusIcon,
  RestoreIcon,
  SquareIcon,
} from "@/components/ZenIcons";

interface TitleBarProps {
  isLocal?: boolean;
  showProfile?: boolean;
  userInitials?: string;
  onOpenProfile?: () => void;
}

export function TitleBar({
  isLocal = false,
  showProfile = false,
  userInitials = "LC",
  onOpenProfile,
}: TitleBarProps) {
  const [isMaximized, setIsMaximized] = useState(false);
  const isMac =
    typeof window !== "undefined" && window.electronAPI?.platform === "darwin";

  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI
      .isMaximized()
      .then(setIsMaximized)
      .catch(() => {});
    const unsubscribe = window.electronAPI.onMaximizeChange((maximized) => {
      setIsMaximized(maximized);
    });

    return () => {
      unsubscribe?.();
    };
  }, []);

  const handleMinimize = () => {
    void window.electronAPI?.minimize();
  };

  const handleMaximize = () => {
    window.electronAPI
      ?.maximize()
      .then(setIsMaximized)
      .catch(() => {});
  };

  const handleClose = () => {
    void window.electronAPI?.close();
  };

  return (
    <header className={isMac ? "desk-bar mac app-drag-region" : "desk-bar app-drag-region"}>
      <div className="desk-left app-no-drag">
        <div className="brand">
          <span className="brand-dot">
            <CheckIcon className="ico-xs" />
          </span>
          <span>MiniCheck</span>
        </div>
        {isLocal && <span className="desk-local">Local</span>}
      </div>

      <div className="desk-right app-no-drag">
        {showProfile && (
          <button
            type="button"
            className="avatar"
            style={{ marginRight: 4 }}
            onClick={onOpenProfile}
            aria-label="Profile"
          >
            {userInitials}
          </button>
        )}

        {!isMac && (
          <>
            <button
              type="button"
              className="win-btn"
              onClick={handleMinimize}
              aria-label="Minimize"
            >
              <MinusIcon className="ico-xs" />
            </button>
            <button
              type="button"
              className="win-btn"
              onClick={handleMaximize}
              aria-label={isMaximized ? "Restore" : "Maximize"}
            >
              {isMaximized ? (
                <RestoreIcon className="ico-xs" />
              ) : (
                <SquareIcon className="ico-xs" />
              )}
            </button>
            <button
              type="button"
              className="win-btn close"
              onClick={handleClose}
              aria-label="Close"
            >
              <CloseIcon className="ico-xs" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}

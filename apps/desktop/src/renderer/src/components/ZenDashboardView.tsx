import {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
  type FormEvent,
} from "react";
import { type ParsedItem, type PresetRoutine } from "@minicheck/presets";
import { SmartPresetsModal } from "@/components/SmartPresetsModal";
import { CloseIcon, CheckIcon, DotsIcon, PlusIcon } from "@/components/ZenIcons";
import { useKeyboardNavigation } from "@/hooks/useKeyboardNavigation";

export interface ZenRoutine {
  id: string;
  name: string;
  icon: string;
  order?: number;
}

export interface ZenItem {
  id: string;
  routine: string;
  name: string;
  isPacked: boolean;
  emoji?: string;
  quantity?: number;
  locationNote?: string;
  order?: number;
}

export interface RestorableZenItem {
  routine: string;
  name: string;
  isPacked: boolean;
  emoji?: string;
  quantity?: number;
  locationNote?: string;
  order?: number;
}

export interface ZenUserProfile {
  name: string;
  email?: string;
  initials: string;
  isLocal: boolean;
}

type ActiveDialog =
  | null
  | "presets"
  | "newList"
  | "listOptions"
  | "clearConfirm"
  | "profile";

interface UndoEntry {
  message: string;
  kind: "items" | "list";
  items: RestorableZenItem[];
  list?: { name: string; icon: string };
}

interface ZenDashboardViewProps {
  routines: ZenRoutine[];
  activeRoutineName: string;
  items: ZenItem[];
  isLoadingRoutines?: boolean;
  isLoadingItems?: boolean;
  userProfile: ZenUserProfile;
  profileOpen: boolean;
  onProfileOpenChange: (open: boolean) => void;
  onSignOut?: () => void;
  onSelectRoutine: (name: string) => void;
  onCreateRoutine: (name: string) => Promise<void>;
  onRenameRoutine: (id: string, name: string, icon: string) => Promise<void>;
  onDeleteRoutine: (id: string) => Promise<void>;
  onToggleItem: (id: string, nextPacked: boolean) => Promise<void>;
  onAddItems: (routineName: string, parsedItems: ParsedItem[]) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onUncheckAll: (routineName: string) => Promise<void>;
  onClearList: (routineName: string) => Promise<void>;
  onRestoreItems: (items: RestorableZenItem[]) => Promise<void>;
  onRestoreDeletedList: (
    name: string,
    icon: string,
    items: RestorableZenItem[]
  ) => Promise<void>;
  onApplyPresetReplace: (
    preset: PresetRoutine,
    targetRoutineName: string
  ) => Promise<void>;
  onApplyPresetAdd: (
    preset: PresetRoutine,
    targetRoutineName: string
  ) => Promise<void>;
}

const SKELETON_WIDTHS = [140, 184, 112, 160, 128];

function parseAddInput(raw: string): string[] {
  return raw
    .split(/[,;\n\r]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function ZenDashboardView({
  routines,
  activeRoutineName,
  items,
  isLoadingRoutines = false,
  isLoadingItems = false,
  userProfile,
  profileOpen,
  onProfileOpenChange,
  onSignOut,
  onSelectRoutine,
  onCreateRoutine,
  onRenameRoutine,
  onDeleteRoutine,
  onToggleItem,
  onAddItems,
  onDeleteItem,
  onUncheckAll,
  onClearList,
  onRestoreItems,
  onRestoreDeletedList,
  onApplyPresetReplace,
  onApplyPresetAdd,
}: ZenDashboardViewProps) {
  const [filter, setFilter] = useState<"all" | "left" | "done">("all");
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [addDraft, setAddDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [localDialog, setLocalDialog] = useState<Exclude<ActiveDialog, "profile">>(null);
  const [newListName, setNewListName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [undoEntry, setUndoEntry] = useState<UndoEntry | null>(null);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const newListInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const activeRoutine = useMemo(
    () =>
      routines.find((r) => r.name === activeRoutineName) ||
      routines[0] ||
      null,
    [routines, activeRoutineName]
  );

  const effectiveRoutineName = activeRoutine?.name || "";
  const activeDialog: ActiveDialog = profileOpen ? "profile" : localDialog;

  const totalCount = items.length;
  const doneCount = items.filter((item) => item.isPacked).length;
  const pct = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;

  const visibleItems = useMemo(() => {
    if (filter === "left") return items.filter((item) => !item.isPacked);
    if (filter === "done") return items.filter((item) => item.isPacked);
    return items;
  }, [items, filter]);

  const parsedDraft = useMemo(() => parseAddInput(addDraft), [addDraft]);
  const showMultiCount =
    (addDraft.includes(",") || addDraft.includes(";")) &&
    parsedDraft.length > 1;

  const closeAllDialogs = useCallback(() => {
    setLocalDialog(null);
    if (profileOpen) onProfileOpenChange(false);
  }, [profileOpen, onProfileOpenChange]);

  const openDialog = useCallback(
    (dialog: Exclude<ActiveDialog, "profile" | null>) => {
      setMenuOpen(false);
      if (profileOpen) onProfileOpenChange(false);
      if (dialog === "newList") setNewListName("");
      if (dialog === "listOptions" && activeRoutine) {
        setRenameValue(activeRoutine.name);
      }
      setLocalDialog(dialog);
    },
    [activeRoutine, profileOpen, onProfileOpenChange]
  );

  const pushUndo = useCallback((entry: UndoEntry) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoEntry(entry);
    undoTimerRef.current = setTimeout(() => {
      setUndoEntry(null);
      undoTimerRef.current = null;
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [menuOpen]);

  useEffect(() => {
    if (profileOpen) {
      setMenuOpen(false);
      setLocalDialog(null);
    }
  }, [profileOpen]);

  useEffect(() => {
    if (localDialog === "newList") {
      newListInputRef.current?.focus();
    } else if (localDialog === "listOptions") {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [localDialog]);

  useEffect(() => {
    if (focusedIndex >= visibleItems.length) {
      setFocusedIndex(visibleItems.length - 1);
    }
  }, [visibleItems.length, focusedIndex]);

  useEffect(() => {
    if (!window.electronAPI?.onTrayAction) return;
    const unsub = window.electronAPI.onTrayAction((action) => {
      if (action === "new-routine") {
        openDialog("newList");
      } else if (action === "reset-today" && effectiveRoutineName) {
        void onUncheckAll(effectiveRoutineName);
      }
    });
    return unsub;
  }, [effectiveRoutineName, onUncheckAll, openDialog]);

  const handleEscape = useCallback(() => {
    if (activeDialog) {
      closeAllDialogs();
      return;
    }
    if (menuOpen) {
      setMenuOpen(false);
    }
  }, [activeDialog, closeAllDialogs, menuOpen]);

  useKeyboardNavigation({
    totalItems: visibleItems.length,
    totalRoutines: routines.length,
    focusedIndex,
    setFocusedIndex,
    onToggleItem: (idx) => {
      const target = visibleItems[idx];
      if (target) {
        void onToggleItem(target.id, !target.isPacked);
      }
    },
    onSelectRoutineIndex: (idx) => {
      const target = routines[idx];
      if (target) {
        onSelectRoutine(target.name);
        setFocusedIndex(-1);
      }
    },
    onFocusQuickAdd: () => {
      addInputRef.current?.focus();
    },
    onEscape: handleEscape,
    isOverlayOpen: Boolean(activeDialog) || menuOpen,
  });

  const handleAddSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!effectiveRoutineName) return;
    const names = parseAddInput(addDraft);
    if (names.length === 0) return;
    setAddDraft("");
    await onAddItems(
      effectiveRoutineName,
      names.map((name) => ({ name }))
    );
    addInputRef.current?.focus();
  };

  const handleRemoveItem = async (item: ZenItem) => {
    const backup: RestorableZenItem = {
      routine: item.routine,
      name: item.name,
      isPacked: item.isPacked,
      emoji: item.emoji,
      quantity: item.quantity,
      locationNote: item.locationNote,
      order: item.order,
    };
    await onDeleteItem(item.id);
    pushUndo({
      message: `Removed ${item.name}`,
      kind: "items",
      items: [backup],
    });
  };

  const handleConfirmClear = async () => {
    if (!effectiveRoutineName) return;
    const backup: RestorableZenItem[] = items.map((item) => ({
      routine: effectiveRoutineName,
      name: item.name,
      isPacked: item.isPacked,
      emoji: item.emoji,
      quantity: item.quantity,
      locationNote: item.locationNote,
      order: item.order,
    }));
    await onClearList(effectiveRoutineName);
    setLocalDialog(null);
    if (backup.length > 0) {
      pushUndo({
        message: `Cleared ${effectiveRoutineName}`,
        kind: "items",
        items: backup,
      });
    }
  };

  const handleCreateListSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const clean = newListName.trim();
    if (!clean) return;
    await onCreateRoutine(clean);
    setNewListName("");
    setLocalDialog(null);
  };

  const handleRenameSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeRoutine) return;
    const clean = renameValue.trim();
    if (!clean) return;
    await onRenameRoutine(activeRoutine.id, clean, activeRoutine.icon);
    setLocalDialog(null);
  };

  const handleDeleteActiveList = async () => {
    if (!activeRoutine || routines.length <= 1) return;
    const deletedList = {
      name: activeRoutine.name,
      icon: activeRoutine.icon,
    };
    const backup: RestorableZenItem[] = items.map((item) => ({
      routine: activeRoutine.name,
      name: item.name,
      isPacked: item.isPacked,
      emoji: item.emoji,
      quantity: item.quantity,
      locationNote: item.locationNote,
      order: item.order,
    }));
    setMenuOpen(false);
    setLocalDialog(null);
    await onDeleteRoutine(activeRoutine.id);
    pushUndo({
      message: `Deleted ${deletedList.name}`,
      kind: "list",
      list: deletedList,
      items: backup,
    });
  };

  const handleUndo = async () => {
    if (!undoEntry) return;
    const entry = undoEntry;
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoEntry(null);
    try {
      if (entry.kind === "list" && entry.list) {
        await onRestoreDeletedList(
          entry.list.name,
          entry.list.icon,
          entry.items
        );
      } else if (entry.items.length > 0) {
        await onRestoreItems(entry.items);
      }
    } catch {
      pushUndo(entry);
    }
  };

  if (isLoadingRoutines) {
    return (
      <main className="zen-wrap" aria-label="Loading">
        <div className="dest-tabs" style={{ overflow: "hidden" }}>
          <span className="skel-bar" style={{ width: 52 }} />
          <span className="skel-bar" style={{ width: 38 }} />
          <span className="skel-bar" style={{ width: 44 }} />
        </div>
        <div className="anchor-row">
          <span className="skel-bar" style={{ width: 128, height: 26 }} />
          <span className="skel-bar" style={{ width: 42 }} />
        </div>
        <div className="hairline" aria-hidden="true" />
        {SKELETON_WIDTHS.map((width) => (
          <div className="skel-row" key={width}>
            <span className="skel-sq" />
            <span className="skel-bar" style={{ width }} />
          </div>
        ))}
      </main>
    );
  }

  return (
    <>
      <main className="zen-wrap">
        <nav className="dest-tabs" aria-label="Lists">
          {routines.map((routine) => {
            const isActive = activeRoutine?.id === routine.id;
            return (
              <button
                key={routine.id}
                type="button"
                className="dest-tab"
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  onSelectRoutine(routine.name);
                  setFocusedIndex(-1);
                }}
              >
                {routine.name}
              </button>
            );
          })}
          <button
            type="button"
            className="dest-add"
            aria-label="New list"
            onClick={() => openDialog("newList")}
          >
            <PlusIcon className="ico-sm" />
          </button>
        </nav>

        <div className="anchor-row">
          <h1 className="anchor-title">
            {activeRoutine ? activeRoutine.name : "MiniCheck"}
          </h1>
          <div className="anchor-meta">
            <span className="anchor-ratio">
              {doneCount} / {totalCount}
            </span>
            <div className="menu-wrap" ref={menuWrapRef}>
              <button
                type="button"
                className="more-btn"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="List options"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <DotsIcon />
              </button>
              {menuOpen && (
                <div className="overlay" role="menu">
                  <button
                    type="button"
                    className="overlay-item"
                    role="menuitem"
                    disabled={!activeRoutine || totalCount === 0}
                    onClick={() => {
                      setMenuOpen(false);
                      if (effectiveRoutineName) {
                        void onUncheckAll(effectiveRoutineName);
                      }
                    }}
                  >
                    Uncheck all
                  </button>
                  <button
                    type="button"
                    className="overlay-item"
                    role="menuitem"
                    onClick={() => openDialog("presets")}
                  >
                    Presets
                  </button>
                  <button
                    type="button"
                    className="overlay-item"
                    role="menuitem"
                    disabled={!activeRoutine}
                    onClick={() => openDialog("listOptions")}
                  >
                    Rename list
                  </button>
                  <div className="overlay-rule" />
                  <button
                    type="button"
                    className="overlay-item"
                    role="menuitem"
                    disabled={!activeRoutine || totalCount === 0}
                    onClick={() => openDialog("clearConfirm")}
                  >
                    Clear list
                  </button>
                  <button
                    type="button"
                    className="overlay-item danger"
                    role="menuitem"
                    disabled={!activeRoutine || routines.length <= 1}
                    onClick={() => void handleDeleteActiveList()}
                  >
                    Delete list
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="hairline" aria-hidden="true">
          <div className="hairline-fill" style={{ width: `${pct}%` }} />
        </div>

        {isLoadingItems ? (
          <div aria-label="Loading items">
            {SKELETON_WIDTHS.map((width) => (
              <div className="skel-row" key={width}>
                <span className="skel-sq" />
                <span className="skel-bar" style={{ width }} />
              </div>
            ))}
          </div>
        ) : totalCount === 0 ? (
          <div className="empty-note">
            <p className="empty-copy">Nothing here yet.</p>
            <button
              type="button"
              className="text-link"
              onClick={() => openDialog("presets")}
            >
              Use a preset
            </button>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="empty-note">
            <p className="empty-copy">
              {filter === "left" ? "All done." : "Nothing done yet."}
            </p>
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setFilter("all");
                setFocusedIndex(-1);
              }}
            >
              Show all
            </button>
          </div>
        ) : (
          <div className="rows" role="list" aria-label="Items">
            {visibleItems.map((item, idx) => {
              const isFocused = idx === focusedIndex;
              return (
                <div
                  key={item.id}
                  className={`row${item.isPacked ? " done" : ""}${isFocused ? " focused" : ""}`}
                  role="listitem"
                >
                  <button
                    type="button"
                    className="row-check-area"
                    aria-pressed={item.isPacked}
                    onClick={() => void onToggleItem(item.id, !item.isPacked)}
                  >
                    <span className={`chk${item.isPacked ? " done" : ""}`}>
                      {item.isPacked && <CheckIcon className="ico-xs" />}
                    </span>
                    <span className="row-text">{item.name}</span>
                  </button>
                  <button
                    type="button"
                    className="row-del"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => void handleRemoveItem(item)}
                  >
                    <CloseIcon className="ico-xs" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <form className="add-row" onSubmit={(e) => void handleAddSubmit(e)}>
          <span className="add-plus" aria-hidden="true">
            <PlusIcon className="ico-sm" />
          </span>
          <input
            ref={addInputRef}
            className="add-input"
            type="text"
            value={addDraft}
            onChange={(e) => setAddDraft(e.target.value)}
            placeholder={activeRoutine ? "Add item" : "Create a list first"}
            disabled={!activeRoutine}
            autoComplete="off"
          />
          {showMultiCount && (
            <span className="add-hint">{parsedDraft.length} items</span>
          )}
        </form>

        <div className="filters" role="tablist" aria-label="Filter items">
          {(
            [
              { id: "all", label: "All" },
              { id: "left", label: "Left" },
              { id: "done", label: "Done" },
            ] as const
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="filter-link"
              role="tab"
              aria-selected={filter === entry.id}
              aria-current={filter === entry.id ? "true" : undefined}
              onClick={() => {
                setFilter(entry.id);
                setFocusedIndex(-1);
              }}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </main>

      <SmartPresetsModal
        open={localDialog === "presets"}
        onOpenChange={(open) => {
          if (!open) setLocalDialog(null);
        }}
        onReplace={async (preset) => {
          await onApplyPresetReplace(preset, effectiveRoutineName);
        }}
        onAdd={async (preset) => {
          await onApplyPresetAdd(preset, effectiveRoutineName);
        }}
      />

      {localDialog === "newList" && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-list-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocalDialog(null);
          }}
        >
          <form
            className="dialog"
            onSubmit={(e) => void handleCreateListSubmit(e)}
          >
            <div className="dialog-head">
              <h2 className="dialog-title" id="new-list-title">
                New list
              </h2>
              <button
                type="button"
                className="more-btn"
                aria-label="Close"
                onClick={() => setLocalDialog(null)}
              >
                <CloseIcon className="ico-sm" />
              </button>
            </div>
            <div className="dialog-body">
              <input
                ref={newListInputRef}
                className="field-input"
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="Weekend"
              />
            </div>
            <div className="dialog-foot">
              <button
                type="button"
                className="text-link"
                onClick={() => setLocalDialog(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={!newListName.trim()}
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {localDialog === "listOptions" && activeRoutine && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="list-options-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocalDialog(null);
          }}
        >
          <form
            className="dialog"
            onSubmit={(e) => void handleRenameSubmit(e)}
          >
            <div className="dialog-head">
              <h2 className="dialog-title" id="list-options-title">
                List options
              </h2>
              <button
                type="button"
                className="more-btn"
                aria-label="Close"
                onClick={() => setLocalDialog(null)}
              >
                <CloseIcon className="ico-sm" />
              </button>
            </div>
            <div className="dialog-body">
              <input
                ref={renameInputRef}
                className="field-input"
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
              />
            </div>
            <div className="dialog-foot split">
              <button
                type="button"
                className="text-link danger"
                disabled={routines.length <= 1}
                onClick={() => void handleDeleteActiveList()}
              >
                Delete list
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={!renameValue.trim()}
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {localDialog === "clearConfirm" && activeRoutine && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocalDialog(null);
          }}
        >
          <div className="dialog">
            <div className="dialog-head">
              <h2 className="dialog-title" id="clear-confirm-title">
                Clear list
              </h2>
              <button
                type="button"
                className="more-btn"
                aria-label="Close"
                onClick={() => setLocalDialog(null)}
              >
                <CloseIcon className="ico-sm" />
              </button>
            </div>
            <div className="dialog-body">
              <p className="dialog-note">
                Remove every item from {activeRoutine.name}.
              </p>
            </div>
            <div className="dialog-foot">
              <button
                type="button"
                className="btn-quiet"
                onClick={() => setLocalDialog(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => void handleConfirmClear()}
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {profileOpen && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onProfileOpenChange(false);
          }}
        >
          <div className="dialog">
            <div className="dialog-head">
              <h2 className="dialog-title" id="profile-dialog-title">
                Profile
              </h2>
              <button
                type="button"
                className="more-btn"
                aria-label="Close"
                onClick={() => onProfileOpenChange(false)}
              >
                <CloseIcon className="ico-sm" />
              </button>
            </div>
            <div className="dialog-body">
              <div className="profile-well">
                <span className="avatar lg">{userProfile.initials}</span>
                <div className="profile-meta">
                  <div className="profile-name">{userProfile.name}</div>
                  <div className="profile-sub">
                    {userProfile.isLocal
                      ? "Stored on this device"
                      : userProfile.email || "Signed in"}
                  </div>
                </div>
              </div>
            </div>
            <div className={onSignOut ? "dialog-foot split" : "dialog-foot"}>
              <button
                type="button"
                className="text-link"
                onClick={() => onProfileOpenChange(false)}
              >
                Close
              </button>
              {onSignOut && (
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() => {
                    onProfileOpenChange(false);
                    onSignOut();
                  }}
                >
                  Sign out
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {undoEntry && (
        <div className="undo-bar" role="status" aria-live="polite">
          <span className="undo-msg">{undoEntry.message}</span>
          {(undoEntry.items.length > 0 || undoEntry.kind === "list") && (
            <button
              type="button"
              className="undo-act"
              onClick={() => void handleUndo()}
            >
              Undo
            </button>
          )}
          <button
            type="button"
            className="more-btn"
            aria-label="Dismiss"
            onClick={() => {
              if (undoTimerRef.current) {
                clearTimeout(undoTimerRef.current);
                undoTimerRef.current = null;
              }
              setUndoEntry(null);
            }}
          >
            <CloseIcon className="ico-xs" />
          </button>
        </div>
      )}
    </>
  );
}

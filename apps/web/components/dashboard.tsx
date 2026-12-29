"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react"
import { useMutation, useQuery } from "convex/react"
import { useClerk, useUser } from "@clerk/nextjs"
import { api, type Id } from "@minicheck/convex"
import {
  SMART_PRESETS,
  type PresetRoutine,
} from "@minicheck/presets"
import { DashboardSkeleton } from "@/components/dashboard-skeleton"
import { SmartPresetsModal } from "@/components/smart-presets-modal"
import { useLocalSession } from "@/components/convex-client-provider"
import { ZenDialog } from "@/components/zen-dialog"
import {
  BrandMark,
  CheckIcon,
  DotsIcon,
  PlusIcon,
  XIcon,
} from "@/components/zen-icons"

const LOCAL_ROUTINES_KEY = "minicheck_web_routines"
const LOCAL_ITEMS_KEY = "minicheck_web_items"
const SKELETON_WIDTHS = [140, 184, 112, 160, 128]

type DialogKind =
  | null
  | "presets"
  | "newList"
  | "listOptions"
  | "clearConfirm"
  | "profile"

type FilterKind = "all" | "left" | "done"

interface ZenRoutine {
  id: string
  name: string
  icon?: string
  order: number
  autoResetTime?: string
  autoResetDays?: number[]
}

interface ZenItem {
  id: string
  routine: string
  name: string
  isPacked: boolean
  order: number
}

interface RestorableItem {
  routine: string
  name: string
  isPacked: boolean
  order: number
}

interface ZenProfile {
  initials: string
  name: string
  email: string
}

interface UndoState {
  message: string
  items: RestorableItem[]
}

interface ZenDashboardViewProps {
  routines: ZenRoutine[]
  items: ZenItem[]
  activeRoutineName: string
  isRoutinesLoading: boolean
  isItemsLoading: boolean
  profile: ZenProfile
  onSelectRoutine: (name: string) => void
  onCreateRoutine: (name: string) => Promise<void>
  onRenameRoutine: (routine: ZenRoutine, nextName: string) => Promise<void>
  onDeleteRoutine: (routine: ZenRoutine) => Promise<void>
  onAddItems: (routineName: string, names: string[]) => Promise<void>
  onToggleItem: (item: ZenItem) => Promise<void>
  onDeleteItem: (item: ZenItem) => Promise<void>
  onUncheckAll: (routineName: string) => Promise<void>
  onClearList: (routineName: string) => Promise<void>
  onRestoreItems: (items: RestorableItem[]) => Promise<void>
  onReplacePreset: (
    preset: PresetRoutine,
    activeRoutine: ZenRoutine | null
  ) => Promise<void>
  onAddPreset: (
    preset: PresetRoutine,
    activeRoutine: ZenRoutine | null
  ) => Promise<void>
  onSignOut: () => Promise<void>
}

function parseAddInput(raw: string): string[] {
  return raw
    .split(/[,;\n\r]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function buildSeedRoutines(): ZenRoutine[] {
  return SMART_PRESETS.map((preset, index) => ({
    id: `r-${preset.id}`,
    name: preset.name,
    icon: preset.icon,
    order: index,
  }))
}

function buildSeedItems(): ZenItem[] {
  const seeded: ZenItem[] = []
  for (const preset of SMART_PRESETS) {
    preset.items.forEach((item, index) => {
      seeded.push({
        id: `i-${preset.id}-${index}`,
        routine: preset.name,
        name: item.name,
        isPacked: false,
        order: index,
      })
    })
  }
  return seeded
}

function readLocalRoutines(): ZenRoutine[] {
  if (typeof window === "undefined") return buildSeedRoutines()
  try {
    const raw = window.localStorage.getItem(LOCAL_ROUTINES_KEY)
    if (raw === null) return buildSeedRoutines()
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return buildSeedRoutines()
    return parsed
      .filter(
        (entry): entry is ZenRoutine =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as ZenRoutine).id === "string" &&
          typeof (entry as ZenRoutine).name === "string"
      )
      .map((entry, index) => ({
        id: entry.id,
        name: entry.name,
        icon: typeof entry.icon === "string" ? entry.icon : "tag",
        order: typeof entry.order === "number" ? entry.order : index,
      }))
      .sort((a, b) => a.order - b.order)
  } catch {
    return buildSeedRoutines()
  }
}

function readLocalItems(): ZenItem[] {
  if (typeof window === "undefined") return buildSeedItems()
  try {
    const raw = window.localStorage.getItem(LOCAL_ITEMS_KEY)
    if (raw === null) return buildSeedItems()
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return buildSeedItems()
    return parsed
      .filter(
        (entry): entry is ZenItem =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as ZenItem).id === "string" &&
          typeof (entry as ZenItem).routine === "string" &&
          typeof (entry as ZenItem).name === "string"
      )
      .map((entry, index) => ({
        id: entry.id,
        routine: entry.routine,
        name: entry.name,
        isPacked: Boolean(entry.isPacked),
        order: typeof entry.order === "number" ? entry.order : index,
      }))
      .sort((a, b) => a.order - b.order)
  } catch {
    return buildSeedItems()
  }
}

function ZenDashboardView({
  routines,
  items,
  activeRoutineName,
  isRoutinesLoading,
  isItemsLoading,
  profile,
  onSelectRoutine,
  onCreateRoutine,
  onRenameRoutine,
  onDeleteRoutine,
  onAddItems,
  onToggleItem,
  onDeleteItem,
  onUncheckAll,
  onClearList,
  onRestoreItems,
  onReplacePreset,
  onAddPreset,
  onSignOut,
}: ZenDashboardViewProps) {
  const [filter, setFilter] = useState<FilterKind>("all")
  const [focusedIndex, setFocusedIndex] = useState<number>(-1)
  const [addDraft, setAddDraft] = useState("")
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<DialogKind>(null)
  const [newListName, setNewListName] = useState("")
  const [renameValue, setRenameValue] = useState("")
  const [undo, setUndo] = useState<UndoState | null>(null)

  const menuWrapRef = useRef<HTMLDivElement>(null)
  const addInputRef = useRef<HTMLInputElement>(null)
  const newListInputRef = useRef<HTMLInputElement>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)

  const activeRoutine = useMemo(
    () =>
      routines.find((routine) => routine.name === activeRoutineName) ??
      routines[0] ??
      null,
    [routines, activeRoutineName]
  )

  const total = items.length
  const done = items.filter((item) => item.isPacked).length
  const pct = total > 0 ? (done / total) * 100 : 0

  const visibleItems = useMemo(() => {
    if (filter === "left") return items.filter((item) => !item.isPacked)
    if (filter === "done") return items.filter((item) => item.isPacked)
    return items
  }, [items, filter])

  const parsedDraft = useMemo(() => parseAddInput(addDraft), [addDraft])
  const showDraftCount =
    /[,;\n\r]/.test(addDraft) && parsedDraft.length > 1

  const openDialog = useCallback(
    (next: DialogKind) => {
      setMenuOpen(false)
      if (next === "newList") {
        setNewListName("")
      }
      if (next === "listOptions" && activeRoutine) {
        setRenameValue(activeRoutine.name)
      }
      setDialog(next)
    },
    [activeRoutine]
  )

  const closeDialog = useCallback(() => {
    setDialog(null)
  }, [])

  useEffect(() => {
    if (dialog === "newList") {
      newListInputRef.current?.focus()
    } else if (dialog === "listOptions") {
      renameInputRef.current?.focus()
    }
  }, [dialog])

  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [menuOpen])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (dialog !== null) return
      if (event.ctrlKey || event.metaKey || event.altKey) return

      const active = document.activeElement as HTMLElement | null
      if (
        event.key === "Escape" &&
        !menuOpen &&
        active === addInputRef.current
      ) {
        event.preventDefault()
        active?.blur()
        return
      }

      const tag = active?.tagName ?? ""
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        active?.isContentEditable
      ) {
        return
      }

      if (event.key === "/") {
        if (addInputRef.current) {
          event.preventDefault()
          addInputRef.current.focus()
        }
        return
      }

      if (event.key === "j" || event.key === "ArrowDown") {
        if (visibleItems.length > 0) {
          event.preventDefault()
          if (tag === "BUTTON" && active?.closest(".row")) {
            active.blur()
          }
          setFocusedIndex((prev) => (prev + 1) % visibleItems.length)
        }
        return
      }

      if (event.key === "k" || event.key === "ArrowUp") {
        if (visibleItems.length > 0) {
          event.preventDefault()
          if (tag === "BUTTON" && active?.closest(".row")) {
            active.blur()
          }
          setFocusedIndex((prev) =>
            prev <= 0 ? visibleItems.length - 1 : prev - 1
          )
        }
        return
      }

      if (event.code === "Space" && visibleItems.length > 0) {
        if (tag === "BUTTON" || tag === "A") return
        event.preventDefault()
        const target =
          focusedIndex >= 0 && focusedIndex < visibleItems.length
            ? visibleItems[focusedIndex]
            : visibleItems[0]
        void onToggleItem(target)
        return
      }

      if (/^[1-9]$/.test(event.key)) {
        const index = parseInt(event.key, 10) - 1
        if (index < routines.length) {
          event.preventDefault()
          setFocusedIndex(-1)
          setMenuOpen(false)
          onSelectRoutine(routines[index].name)
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [
    dialog,
    focusedIndex,
    menuOpen,
    onSelectRoutine,
    onToggleItem,
    routines,
    visibleItems,
  ])

  const handleSubmitAdd = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeRoutine) return
    const names = parseAddInput(addDraft)
    if (names.length === 0) return
    setAddDraft("")
    await onAddItems(activeRoutine.name, names)
    addInputRef.current?.focus()
  }

  const handleRemoveItem = async (item: ZenItem) => {
    const backup: RestorableItem = {
      routine: item.routine,
      name: item.name,
      isPacked: item.isPacked,
      order: item.order,
    }
    await onDeleteItem(item)
    setUndo({
      message: `Removed ${item.name}`,
      items: [backup],
    })
  }

  const handleConfirmClear = async () => {
    if (!activeRoutine) return
    const backup: RestorableItem[] = items.map((item) => ({
      routine: item.routine,
      name: item.name,
      isPacked: item.isPacked,
      order: item.order,
    }))
    await onClearList(activeRoutine.name)
    closeDialog()
    if (backup.length > 0) {
      setUndo({
        message: `Cleared ${activeRoutine.name}`,
        items: backup,
      })
    }
  }

  const handleDeleteList = async () => {
    if (!activeRoutine || routines.length <= 1) return
    const deletedName = activeRoutine.name
    setMenuOpen(false)
    closeDialog()
    await onDeleteRoutine(activeRoutine)
    setFocusedIndex(-1)
    setUndo({
      message: `Deleted ${deletedName}`,
      items: [],
    })
  }

  const handleCreateListSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const clean = newListName.trim()
    if (!clean) return
    await onCreateRoutine(clean)
    setNewListName("")
    setFocusedIndex(-1)
    closeDialog()
  }

  const handleRenameSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeRoutine) return
    const clean = renameValue.trim()
    if (!clean) return
    await onRenameRoutine(activeRoutine, clean)
    closeDialog()
  }

  const handleUndo = async () => {
    if (!undo || undo.items.length === 0) return
    const prevUndo = undo
    setUndo(null)
    try {
      await onRestoreItems(prevUndo.items)
    } catch {
      setUndo(prevUndo)
    }
  }

  const handleUncheckAllClick = async () => {
    if (!activeRoutine) return
    setMenuOpen(false)
    await onUncheckAll(activeRoutine.name)
  }

  const handleSignOutClick = async () => {
    closeDialog()
    await onSignOut()
  }

  if (isRoutinesLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="zen-shell">
      <header className="web-hdr">
        <BrandMark />
        <button
          type="button"
          className="zen-btn avatar-btn"
          aria-label="Profile"
          onClick={() => openDialog("profile")}
        >
          <span className="avatar-circle">{profile.initials}</span>
        </button>
      </header>

      <main className="zen-wrap">
        <nav className="dest-tabs" aria-label="Lists">
          {routines.map((routine) => {
            const isActive = activeRoutine?.id === routine.id
            return (
              <button
                key={routine.id}
                type="button"
                className="zen-btn dest-tab"
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  setFocusedIndex(-1)
                  setMenuOpen(false)
                  onSelectRoutine(routine.name)
                }}
              >
                {routine.name}
              </button>
            )
          })}
          <button
            type="button"
            className="zen-btn dest-add"
            aria-label="New list"
            onClick={() => openDialog("newList")}
          >
            <PlusIcon className="zen-ico-sm" />
          </button>
        </nav>

        <div className="anchor-row">
          <h1 className="anchor-title">
            {activeRoutine ? activeRoutine.name : "MiniCheck"}
          </h1>
          <div className="anchor-meta">
            <span className="anchor-ratio">
              {done} / {total}
            </span>
            <div className="menu-wrap" ref={menuWrapRef}>
              <button
                type="button"
                className="zen-btn more-btn"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="List options"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <DotsIcon />
              </button>
              {menuOpen ? (
                <div className="overlay" role="menu">
                  <button
                    type="button"
                    className="zen-btn overlay-item"
                    role="menuitem"
                    disabled={!activeRoutine || total === 0}
                    onClick={() => void handleUncheckAllClick()}
                  >
                    Uncheck all
                  </button>
                  <button
                    type="button"
                    className="zen-btn overlay-item"
                    role="menuitem"
                    onClick={() => openDialog("presets")}
                  >
                    Presets
                  </button>
                  <button
                    type="button"
                    className="zen-btn overlay-item"
                    role="menuitem"
                    disabled={!activeRoutine}
                    onClick={() => openDialog("listOptions")}
                  >
                    Rename list
                  </button>
                  <div className="overlay-rule" />
                  <button
                    type="button"
                    className="zen-btn overlay-item"
                    role="menuitem"
                    disabled={!activeRoutine || total === 0}
                    onClick={() => openDialog("clearConfirm")}
                  >
                    Clear list
                  </button>
                  <button
                    type="button"
                    className="zen-btn overlay-item danger"
                    role="menuitem"
                    disabled={!activeRoutine || routines.length <= 1}
                    onClick={() => void handleDeleteList()}
                  >
                    Delete list
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="hairline" aria-hidden="true">
          <div className="hairline-fill" style={{ width: `${pct}%` }} />
        </div>

        {isItemsLoading ? (
          <div aria-label="Loading">
            {SKELETON_WIDTHS.map((width) => (
              <div className="skel-row" key={width}>
                <span className="skel-sq" />
                <span className="skel-bar" style={{ width }} />
              </div>
            ))}
          </div>
        ) : total === 0 ? (
          <div className="empty-note">
            <p className="empty-copy">Nothing here yet.</p>
            <button
              type="button"
              className="zen-btn text-link"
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
              className="zen-btn text-link"
              onClick={() => {
                setFilter("all")
                setFocusedIndex(-1)
              }}
            >
              Show all
            </button>
          </div>
        ) : (
          <div className="rows" role="list" aria-label="Items">
            {visibleItems.map((item, index) => {
              const isFocused = index === focusedIndex
              const rowClass = [
                "row",
                item.isPacked ? "done" : "",
                isFocused ? "focused" : "",
              ]
                .filter(Boolean)
                .join(" ")
              return (
                <div className={rowClass} role="listitem" key={item.id}>
                  <button
                    type="button"
                    className="zen-btn row-check-area"
                    aria-pressed={item.isPacked}
                    onClick={() => void onToggleItem(item)}
                  >
                    <span
                      className={item.isPacked ? "chk done" : "chk"}
                      aria-hidden="true"
                    >
                      {item.isPacked ? (
                        <CheckIcon className="zen-ico-xs" />
                      ) : null}
                    </span>
                    <span className="row-text">{item.name}</span>
                  </button>
                  <button
                    type="button"
                    className="zen-btn row-del"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => void handleRemoveItem(item)}
                  >
                    <XIcon className="zen-ico-xs" />
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <form className="add-row" onSubmit={(event) => void handleSubmitAdd(event)}>
          <span className="add-plus" aria-hidden="true">
            <PlusIcon className="zen-ico-sm" />
          </span>
          <input
            ref={addInputRef}
            className="add-input"
            type="text"
            value={addDraft}
            onChange={(event) => setAddDraft(event.target.value)}
            placeholder="Add item"
            disabled={!activeRoutine}
            autoComplete="off"
          />
          {showDraftCount ? (
            <span className="add-hint">{parsedDraft.length} items</span>
          ) : null}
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
              role="tab"
              aria-selected={filter === entry.id}
              aria-current={filter === entry.id ? "true" : undefined}
              className="zen-btn filter-link"
              onClick={() => {
                setFilter(entry.id)
                setFocusedIndex(-1)
              }}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </main>

      <SmartPresetsModal
        open={dialog === "presets"}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
        onReplacePreset={async (preset) => {
          await onReplacePreset(preset, activeRoutine)
          setFocusedIndex(-1)
        }}
        onAddPreset={async (preset) => {
          await onAddPreset(preset, activeRoutine)
          setFocusedIndex(-1)
        }}
      />

      <ZenDialog
        open={dialog === "newList"}
        title="New list"
        onClose={closeDialog}
        footer={
          <>
            <button
              type="button"
              className="zen-btn text-link"
              onClick={closeDialog}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="new-list-form"
              className="zen-btn btn-primary"
              disabled={!newListName.trim()}
            >
              Create
            </button>
          </>
        }
      >
        <form
          id="new-list-form"
          onSubmit={(event) => void handleCreateListSubmit(event)}
        >
          <input
            ref={newListInputRef}
            className="field-input"
            type="text"
            value={newListName}
            onChange={(event) => setNewListName(event.target.value)}
            placeholder="Weekend"
            autoComplete="off"
          />
        </form>
      </ZenDialog>

      <ZenDialog
        open={dialog === "listOptions"}
        title="List options"
        onClose={closeDialog}
        splitFooter
        footer={
          <>
            <button
              type="button"
              className="zen-btn text-link text-link-danger"
              disabled={!activeRoutine || routines.length <= 1}
              onClick={() => void handleDeleteList()}
            >
              Delete list
            </button>
            <button
              type="submit"
              form="rename-list-form"
              className="zen-btn btn-primary"
              disabled={!renameValue.trim()}
            >
              Save
            </button>
          </>
        }
      >
        <form
          id="rename-list-form"
          onSubmit={(event) => void handleRenameSubmit(event)}
        >
          <input
            ref={renameInputRef}
            className="field-input"
            type="text"
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            autoComplete="off"
          />
        </form>
      </ZenDialog>

      <ZenDialog
        open={dialog === "clearConfirm"}
        title="Clear list"
        onClose={closeDialog}
        footer={
          <>
            <button
              type="button"
              className="zen-btn btn-quiet"
              onClick={closeDialog}
            >
              Cancel
            </button>
            <button
              type="button"
              className="zen-btn btn-danger"
              onClick={() => void handleConfirmClear()}
            >
              Clear
            </button>
          </>
        }
      >
        <p className="dialog-note">
          Remove every item from {activeRoutine ? activeRoutine.name : "this list"}.
        </p>
      </ZenDialog>

      <ZenDialog
        open={dialog === "profile"}
        title="Profile"
        onClose={closeDialog}
        splitFooter
        footer={
          <>
            <button
              type="button"
              className="zen-btn text-link"
              onClick={closeDialog}
            >
              Close
            </button>
            <button
              type="button"
              className="zen-btn btn-quiet"
              onClick={() => void handleSignOutClick()}
            >
              Sign out
            </button>
          </>
        }
      >
        <div className="profile-well">
          <span className="avatar-lg">{profile.initials}</span>
          <div className="profile-meta">
            <div className="profile-name">{profile.name}</div>
            <div className="profile-email">{profile.email}</div>
          </div>
        </div>
      </ZenDialog>

      {undo ? (
        <div className="undo-bar" role="status" aria-live="polite">
          <span className="undo-msg">{undo.message}</span>
          {undo.items.length > 0 ? (
            <button
              type="button"
              className="zen-btn undo-act"
              onClick={() => void handleUndo()}
            >
              Undo
            </button>
          ) : null}
          <button
            type="button"
            className="zen-btn more-btn"
            aria-label="Dismiss"
            onClick={() => setUndo(null)}
          >
            <XIcon className="zen-ico-xs" />
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function OnlineDashboard() {
  const { user } = useUser()
  const { signOut } = useClerk()
  const [selectedRoutine, setSelectedRoutine] = useState("")

  const ensureInitialized = useMutation(api.minicheck.ensureInitialized)
  const addRoutine = useMutation(api.minicheck.addRoutine)
  const updateRoutine = useMutation(api.minicheck.updateRoutine)
  const deleteRoutine = useMutation(api.minicheck.deleteRoutine)
  const addItemsBatch = useMutation(api.minicheck.addItemsBatch)
  const applyPreset = useMutation(api.minicheck.applyPreset)
  const toggleItem = useMutation(api.minicheck.toggleItem)
  const deleteItem = useMutation(api.minicheck.deleteItem)
  const resetItems = useMutation(api.minicheck.resetItems)
  const deleteAllItems = useMutation(api.minicheck.deleteAllItems)
  const restoreItems = useMutation(api.minicheck.restoreItems)

  const rawRoutines = useQuery(api.minicheck.listRoutines)
  const isRoutinesLoading = rawRoutines === undefined

  const routines = useMemo<ZenRoutine[]>(
    () =>
      (rawRoutines ?? []).map((routine, index) => ({
        id: routine._id,
        name: routine.name,
        icon: routine.icon,
        order: routine.order ?? index,
        autoResetTime: routine.autoResetTime,
        autoResetDays: routine.autoResetDays,
      })),
    [rawRoutines]
  )

  const activeRoutine =
    routines.find((routine) => routine.name === selectedRoutine) ??
    routines[0] ??
    null
  const effectiveRoutine = activeRoutine?.name ?? ""

  const rawItems = useQuery(
    api.minicheck.listItems,
    effectiveRoutine ? { routine: effectiveRoutine } : "skip"
  )
  const isItemsLoading = effectiveRoutine ? rawItems === undefined : false

  const items = useMemo<ZenItem[]>(
    () =>
      (rawItems ?? []).map((item, index) => ({
        id: item._id,
        routine: item.routine,
        name: item.name,
        isPacked: item.isPacked,
        order: item.order ?? index,
      })),
    [rawItems]
  )

  useEffect(() => {
    void ensureInitialized()
  }, [ensureInitialized])

  const profile = useMemo<ZenProfile>(() => {
    const fullName =
      user?.fullName ||
      [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
      "Account"
    const email = user?.primaryEmailAddress?.emailAddress || ""
    const initials =
      fullName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("") || "MC"
    return { initials, name: fullName, email }
  }, [user])

  return (
    <ZenDashboardView
      routines={routines}
      items={items}
      activeRoutineName={effectiveRoutine}
      isRoutinesLoading={isRoutinesLoading}
      isItemsLoading={isItemsLoading}
      profile={profile}
      onSelectRoutine={setSelectedRoutine}
      onCreateRoutine={async (name) => {
        const duplicate = routines.find(
          (entry) => entry.name.toLowerCase() === name.toLowerCase()
        )
        if (duplicate) {
          setSelectedRoutine(duplicate.name)
          return
        }
        await addRoutine({ name, icon: "tag" })
        setSelectedRoutine(name)
      }}
      onRenameRoutine={async (routine, nextName) => {
        const duplicate = routines.find(
          (entry) =>
            entry.id !== routine.id &&
            entry.name.toLowerCase() === nextName.toLowerCase()
        )
        if (duplicate) return
        await updateRoutine({
          id: routine.id as Id<"routines">,
          name: nextName,
          icon: routine.icon || "tag",
          ...(routine.autoResetTime !== undefined
            ? { autoResetTime: routine.autoResetTime }
            : {}),
          ...(routine.autoResetDays !== undefined
            ? { autoResetDays: routine.autoResetDays }
            : {}),
        })
        setSelectedRoutine(nextName)
      }}
      onDeleteRoutine={async (routine) => {
        const nextActive = routines.find((entry) => entry.id !== routine.id)
        await deleteRoutine({ id: routine.id as Id<"routines"> })
        setSelectedRoutine(nextActive?.name ?? "")
      }}
      onAddItems={async (routineName, names) => {
        await addItemsBatch({
          routine: routineName,
          items: names.map((name) => ({ name })),
        })
      }}
      onToggleItem={async (item) => {
        await toggleItem({
          id: item.id as Id<"items">,
          isPacked: !item.isPacked,
        })
      }}
      onDeleteItem={async (item) => {
        await deleteItem({ id: item.id as Id<"items"> })
      }}
      onUncheckAll={async (routineName) => {
        await resetItems({ routine: routineName })
      }}
      onClearList={async (routineName) => {
        await deleteAllItems({ routine: routineName })
      }}
      onRestoreItems={async (itemsToRestore) => {
        await restoreItems({
          items: itemsToRestore.map((entry) => ({
            routine: entry.routine,
            name: entry.name,
            isPacked: entry.isPacked,
            order: entry.order,
          })),
        })
      }}
      onReplacePreset={async (preset, current) => {
        const cleanItems = preset.items.map((item) => ({ name: item.name }))
        if (!current) {
          const result = await applyPreset({
            name: preset.name,
            icon: preset.icon,
            items: cleanItems,
          })
          setSelectedRoutine(result?.routineName ?? preset.name)
          return
        }
        const snapshot = (rawItems ?? [])
          .filter((item) => item.routine === current.name)
          .map((item, index) => ({
            routine: item.routine,
            name: item.name,
            isPacked: item.isPacked,
            order: item.order ?? index,
            ...(item.emoji ? { emoji: item.emoji } : {}),
            ...(item.quantity ? { quantity: item.quantity } : {}),
            ...(item.locationNote ? { locationNote: item.locationNote } : {}),
          }))
        await deleteAllItems({ routine: current.name })
        try {
          await addItemsBatch({ routine: current.name, items: cleanItems })
        } catch (error) {
          if (snapshot.length > 0) {
            await restoreItems({ items: snapshot })
          }
          throw error
        }
      }}
      onAddPreset={async (preset, current) => {
        const cleanItems = preset.items.map((item) => ({ name: item.name }))
        const result = await applyPreset({
          name: preset.name,
          icon: current?.icon || preset.icon,
          items: cleanItems,
          targetRoutine: current?.name,
        })
        if (result?.routineName) {
          setSelectedRoutine(result.routineName)
        }
      }}
      onSignOut={async () => {
        await signOut()
      }}
    />
  )
}

const LOCAL_PROFILE: ZenProfile = {
  initials: "LC",
  name: "Local workspace",
  email: "Stored in this browser",
}

export function LocalDashboard() {
  const { signOutLocal } = useLocalSession()
  const [routines, setRoutines] = useState<ZenRoutine[]>(() =>
    readLocalRoutines()
  )
  const [allItems, setAllItems] = useState<ZenItem[]>(() => readLocalItems())
  const [selectedRoutine, setSelectedRoutine] = useState<string>("")

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_ROUTINES_KEY, JSON.stringify(routines))
    } catch {
      return
    }
  }, [routines])

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_ITEMS_KEY, JSON.stringify(allItems))
    } catch {
      return
    }
  }, [allItems])

  const activeRoutine =
    routines.find((routine) => routine.name === selectedRoutine) ??
    routines[0] ??
    null
  const effectiveRoutine = activeRoutine?.name ?? ""

  const items = useMemo(
    () =>
      effectiveRoutine
        ? allItems
            .filter((item) => item.routine === effectiveRoutine)
            .sort((a, b) => a.order - b.order)
        : [],
    [allItems, effectiveRoutine]
  )

  return (
    <ZenDashboardView
      routines={routines}
      items={items}
      activeRoutineName={effectiveRoutine}
      isRoutinesLoading={false}
      isItemsLoading={false}
      profile={LOCAL_PROFILE}
      onSelectRoutine={setSelectedRoutine}
      onCreateRoutine={async (name) => {
        const duplicate = routines.find(
          (entry) => entry.name.toLowerCase() === name.toLowerCase()
        )
        if (duplicate) {
          setSelectedRoutine(duplicate.name)
          return
        }
        const nextOrder =
          routines.reduce((max, entry) => Math.max(max, entry.order), -1) + 1
        setRoutines((prev) => [
          ...prev,
          { id: createLocalId("r"), name, icon: "tag", order: nextOrder },
        ])
        setSelectedRoutine(name)
      }}
      onRenameRoutine={async (routine, nextName) => {
        const duplicate = routines.find(
          (entry) =>
            entry.id !== routine.id &&
            entry.name.toLowerCase() === nextName.toLowerCase()
        )
        if (duplicate) return
        setRoutines((prev) =>
          prev.map((entry) =>
            entry.id === routine.id ? { ...entry, name: nextName } : entry
          )
        )
        setAllItems((prev) =>
          prev.map((entry) =>
            entry.routine === routine.name
              ? { ...entry, routine: nextName }
              : entry
          )
        )
        setSelectedRoutine(nextName)
      }}
      onDeleteRoutine={async (routine) => {
        const remaining = routines.filter((entry) => entry.id !== routine.id)
        setRoutines(remaining)
        setAllItems((prev) =>
          prev.filter((entry) => entry.routine !== routine.name)
        )
        setSelectedRoutine(remaining[0]?.name ?? "")
      }}
      onAddItems={async (routineName, names) => {
        setAllItems((prev) => {
          let nextOrder = prev
            .filter((entry) => entry.routine === routineName)
            .reduce((max, entry) => Math.max(max, entry.order), -1)
          const added: ZenItem[] = names.map((name) => {
            nextOrder += 1
            return {
              id: createLocalId("i"),
              routine: routineName,
              name,
              isPacked: false,
              order: nextOrder,
            }
          })
          return [...prev, ...added]
        })
      }}
      onToggleItem={async (item) => {
        setAllItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, isPacked: !entry.isPacked }
              : entry
          )
        )
      }}
      onDeleteItem={async (item) => {
        setAllItems((prev) => prev.filter((entry) => entry.id !== item.id))
      }}
      onUncheckAll={async (routineName) => {
        setAllItems((prev) =>
          prev.map((entry) =>
            entry.routine === routineName ? { ...entry, isPacked: false } : entry
          )
        )
      }}
      onClearList={async (routineName) => {
        setAllItems((prev) =>
          prev.filter((entry) => entry.routine !== routineName)
        )
      }}
      onRestoreItems={async (itemsToRestore) => {
        setAllItems((prev) => {
          const restored: ZenItem[] = itemsToRestore.map((entry) => ({
            id: createLocalId("i"),
            routine: entry.routine,
            name: entry.name,
            isPacked: entry.isPacked,
            order: entry.order,
          }))
          return [...prev, ...restored].sort((a, b) => a.order - b.order)
        })
      }}
      onReplacePreset={async (preset, current) => {
        const targetName = current?.name ?? preset.name
        if (!current) {
          setRoutines((prev) => [
            ...prev,
            {
              id: createLocalId("r"),
              name: targetName,
              icon: preset.icon,
              order: 0,
            },
          ])
          setSelectedRoutine(targetName)
        }
        const replacement: ZenItem[] = preset.items.map((item, index) => ({
          id: createLocalId("i"),
          routine: targetName,
          name: item.name,
          isPacked: false,
          order: index,
        }))
        setAllItems((prev) => [
          ...prev.filter((entry) => entry.routine !== targetName),
          ...replacement,
        ])
      }}
      onAddPreset={async (preset, current) => {
        const targetName = current?.name ?? preset.name
        if (!current) {
          setRoutines((prev) => [
            ...prev,
            {
              id: createLocalId("r"),
              name: targetName,
              icon: preset.icon,
              order: 0,
            },
          ])
          setSelectedRoutine(targetName)
        }
        setAllItems((prev) => {
          const existing = prev.filter((entry) => entry.routine === targetName)
          const existingNames = new Set(
            existing.map((entry) => entry.name.toLowerCase().trim())
          )
          let nextOrder = existing.reduce(
            (max, entry) => Math.max(max, entry.order),
            -1
          )
          const added: ZenItem[] = []
          for (const item of preset.items) {
            const clean = item.name.trim()
            if (!clean || existingNames.has(clean.toLowerCase())) continue
            nextOrder += 1
            added.push({
              id: createLocalId("i"),
              routine: targetName,
              name: clean,
              isPacked: false,
              order: nextOrder,
            })
          }
          return [...prev, ...added]
        })
      }}
      onSignOut={async () => {
        signOutLocal()
      }}
    />
  )
}

export function Dashboard() {
  return <OnlineDashboard />
}

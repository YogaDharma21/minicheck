import { useEffect, useRef } from "react";

interface UseKeyboardNavigationProps {
  totalItems: number;
  totalRoutines: number;
  focusedIndex: number;
  setFocusedIndex: (index: number | ((prev: number) => number)) => void;
  onToggleItem: (index: number) => void;
  onSelectRoutineIndex: (index: number) => void;
  onFocusQuickAdd: () => void;
  onEscape?: () => void;
  isOverlayOpen?: boolean;
}

export function useKeyboardNavigation({
  totalItems,
  totalRoutines,
  focusedIndex,
  setFocusedIndex,
  onToggleItem,
  onSelectRoutineIndex,
  onFocusQuickAdd,
  onEscape,
  isOverlayOpen = false,
}: UseKeyboardNavigationProps) {
  const propsRef = useRef({
    totalItems,
    totalRoutines,
    focusedIndex,
    setFocusedIndex,
    onToggleItem,
    onSelectRoutineIndex,
    onFocusQuickAdd,
    onEscape,
    isOverlayOpen,
  });

  propsRef.current = {
    totalItems,
    totalRoutines,
    focusedIndex,
    setFocusedIndex,
    onToggleItem,
    onSelectRoutineIndex,
    onFocusQuickAdd,
    onEscape,
    isOverlayOpen,
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const state = propsRef.current;

      if (event.key === "Escape") {
        if (state.isOverlayOpen) {
          event.preventDefault();
          state.onEscape?.();
          return;
        }
        const active = document.activeElement as HTMLElement | null;
        if (
          active &&
          (active.tagName === "INPUT" ||
            active.tagName === "TEXTAREA" ||
            active.isContentEditable)
        ) {
          active.blur();
        }
        return;
      }

      if (state.isOverlayOpen) return;

      const target = event.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "A" ||
          target.isContentEditable);

      if (isInput) return;

      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault();
        state.onFocusQuickAdd();
        return;
      }

      if (
        (event.key === "j" || event.key === "ArrowDown") &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        if (state.totalItems > 0) {
          event.preventDefault();
          const active = document.activeElement as HTMLElement | null;
          if (active?.tagName === "BUTTON") {
            active.blur();
          }
          state.setFocusedIndex((prev) => (prev + 1) % state.totalItems);
        }
        return;
      }

      if (
        (event.key === "k" || event.key === "ArrowUp") &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        if (state.totalItems > 0) {
          event.preventDefault();
          const active = document.activeElement as HTMLElement | null;
          if (active?.tagName === "BUTTON") {
            active.blur();
          }
          state.setFocusedIndex((prev) =>
            prev < 0
              ? state.totalItems - 1
              : (prev - 1 + state.totalItems) % state.totalItems
          );
        }
        return;
      }

      if (
        (event.code === "Space" || event.key === " ") &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        if (target?.tagName === "BUTTON") return;
        if (state.totalItems > 0) {
          event.preventDefault();
          const idx = state.focusedIndex >= 0 ? state.focusedIndex : 0;
          state.onToggleItem(idx);
        }
        return;
      }

      if (
        /^[1-9]$/.test(event.key) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        const idx = parseInt(event.key, 10) - 1;
        if (idx < state.totalRoutines) {
          event.preventDefault();
          state.onSelectRoutineIndex(idx);
          state.setFocusedIndex(-1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { SMART_PRESETS, type PresetRoutine } from "@minicheck/presets";

export interface LocalRoutine {
  _id: string;
  name: string;
}

export interface LocalItem {
  _id: string;
  routine: string;
  name: string;
  isPacked: boolean;
  order: number;
}

export interface LocalRestorableItem {
  routine: string;
  name: string;
  isPacked: boolean;
  order?: number;
}

export interface LocalUser {
  fullName: string;
  firstName: string;
  primaryEmailAddress: { emailAddress: string };
  imageUrl: null;
}

interface LocalState {
  routines: LocalRoutine[];
  items: LocalItem[];
}

interface LocalModeContextValue {
  isSignedIn: boolean;
  user: LocalUser;
  routines: LocalRoutine[];
  items: LocalItem[];
  signIn: () => void;
  signOut: () => void;
  addRoutine: (name: string) => string;
  renameRoutine: (id: string, newName: string) => void;
  deleteRoutine: (id: string) => string | undefined;
  addItem: (routine: string, name: string) => void;
  addItemsBatch: (routine: string, names: string[]) => void;
  toggleItem: (id: string, nextPacked: boolean) => void;
  deleteItem: (id: string) => void;
  resetItems: (routine: string) => void;
  deleteAllItems: (routine: string) => void;
  restoreItems: (backup: LocalRestorableItem[]) => void;
  applyPresetReplace: (preset: PresetRoutine, targetRoutine?: string) => string;
  applyPresetAdd: (preset: PresetRoutine, targetRoutine?: string) => string;
}

const LOCAL_USER: LocalUser = {
  fullName: "Local Preview",
  firstName: "Local",
  primaryEmailAddress: { emailAddress: "local@minicheck.app" },
  imageUrl: null,
};

const INITIAL_DONE_BY_PRESET: Record<string, Set<string>> = {
  campus: new Set(["Laptop", "Laptop Charger", "Earphones"]),
  work: new Set(["Laptop", "Charger", "Notebook", "Wallet"]),
  travel: new Set(["Passport", "Wallet"]),
};

function createInitialSeed(): LocalState {
  const routines: LocalRoutine[] = SMART_PRESETS.map((preset) => ({
    _id: `local-routine-${preset.id}`,
    name: preset.name,
  }));

  const items: LocalItem[] = [];
  let index = 0;

  for (const preset of SMART_PRESETS) {
    const doneSet = INITIAL_DONE_BY_PRESET[preset.id];
    preset.items.forEach((item, order) => {
      index += 1;
      items.push({
        _id: `local-item-${index}`,
        routine: preset.name,
        name: item.name,
        isPacked: doneSet ? doneSet.has(item.name) : false,
        order,
      });
    });
  }

  return { routines, items };
}

const LocalModeContext = createContext<LocalModeContextValue | null>(null);

export function LocalModeProvider({ children }: { children: React.ReactNode }) {
  const seqRef = useRef(200);
  const nextId = useCallback((prefix: string) => {
    seqRef.current += 1;
    return `${prefix}-${seqRef.current}`;
  }, []);

  const [isSignedIn, setIsSignedIn] = useState(true);
  const [state, setState] = useState<LocalState>(() => createInitialSeed());

  const signIn = useCallback(() => setIsSignedIn(true), []);
  const signOut = useCallback(() => setIsSignedIn(false), []);

  const addRoutine = useCallback(
    (rawName: string) => {
      const name = rawName.trim();
      if (!name) return "";
      const existing = state.routines.find(
        (r) => r.name.toLowerCase() === name.toLowerCase()
      );
      if (existing) return existing.name;
      const id = nextId("local-routine");
      setState((prev) => {
        if (
          prev.routines.some((r) => r.name.toLowerCase() === name.toLowerCase())
        ) {
          return prev;
        }
        return {
          ...prev,
          routines: [...prev.routines, { _id: id, name }],
        };
      });
      return name;
    },
    [nextId, state.routines]
  );

  const renameRoutine = useCallback((id: string, rawNewName: string) => {
    const newName = rawNewName.trim();
    if (!newName) return;
    setState((prev) => {
      const target = prev.routines.find((r) => r._id === id);
      if (!target || target.name === newName) return prev;
      const duplicate = prev.routines.some(
        (r) =>
          r._id !== id && r.name.toLowerCase() === newName.toLowerCase()
      );
      if (duplicate) return prev;
      const oldName = target.name;
      return {
        routines: prev.routines.map((r) =>
          r._id === id ? { ...r, name: newName } : r
        ),
        items: prev.items.map((it) =>
          it.routine === oldName ? { ...it, routine: newName } : it
        ),
      };
    });
  }, []);

  const deleteRoutine = useCallback(
    (id: string) => {
      const target = state.routines.find((r) => r._id === id);
      if (!target || state.routines.length <= 1) return undefined;
      setState((prev) => {
        if (prev.routines.length <= 1) return prev;
        const found = prev.routines.find((r) => r._id === id);
        if (!found) return prev;
        return {
          routines: prev.routines.filter((r) => r._id !== id),
          items: prev.items.filter((it) => it.routine !== found.name),
        };
      });
      return target.name;
    },
    [state.routines]
  );

  const addItem = useCallback(
    (routine: string, rawName: string) => {
      const name = rawName.trim();
      if (!routine || !name) return;
      const id = nextId("local-item");
      setState((prev) => {
        const maxOrder = prev.items
          .filter((it) => it.routine === routine)
          .reduce((m, it) => Math.max(m, it.order), -1);
        return {
          ...prev,
          items: [
            ...prev.items,
            { _id: id, routine, name, isPacked: false, order: maxOrder + 1 },
          ],
        };
      });
    },
    [nextId]
  );

  const addItemsBatch = useCallback(
    (routine: string, names: string[]) => {
      const cleaned = names.map((n) => n.trim()).filter(Boolean);
      if (!routine || cleaned.length === 0) return;
      const ids = cleaned.map(() => nextId("local-item"));
      setState((prev) => {
        let order = prev.items
          .filter((it) => it.routine === routine)
          .reduce((m, it) => Math.max(m, it.order), -1);
        const created = cleaned.map((name, idx) => {
          order += 1;
          return {
            _id: ids[idx],
            routine,
            name,
            isPacked: false,
            order,
          };
        });
        return { ...prev, items: [...prev.items, ...created] };
      });
    },
    [nextId]
  );

  const toggleItem = useCallback((id: string, nextPacked: boolean) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it._id === id ? { ...it, isPacked: nextPacked } : it
      ),
    }));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it._id !== id),
    }));
  }, []);

  const resetItems = useCallback((routine: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.routine === routine ? { ...it, isPacked: false } : it
      ),
    }));
  }, []);

  const deleteAllItems = useCallback((routine: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.routine !== routine),
    }));
  }, []);

  const restoreItems = useCallback(
    (backup: LocalRestorableItem[]) => {
      if (backup.length === 0) return;
      const ids = backup.map(() => nextId("local-item"));
      setState((prev) => {
        const restored = backup.map((it, idx) => ({
          _id: ids[idx],
          routine: it.routine,
          name: it.name,
          isPacked: it.isPacked,
          order: it.order ?? prev.items.length + idx,
        }));
        return {
          ...prev,
          items: [...prev.items, ...restored].sort((a, b) => a.order - b.order),
        };
      });
    },
    [nextId]
  );

  const applyPresetReplace = useCallback(
    (preset: PresetRoutine, targetRoutine?: string) => {
      const destination = targetRoutine?.trim() || preset.name;
      const routineId = nextId("local-routine");
      const itemIds = preset.items.map(() => nextId("local-item"));
      setState((prev) => {
        const exists = prev.routines.some(
          (r) => r.name.toLowerCase() === destination.toLowerCase()
        );
        const routines = exists
          ? prev.routines
          : [...prev.routines, { _id: routineId, name: destination }];
        const remaining = prev.items.filter(
          (it) => it.routine.toLowerCase() !== destination.toLowerCase()
        );
        const inserted = preset.items.map((item, idx) => ({
          _id: itemIds[idx],
          routine: destination,
          name: item.name,
          isPacked: false,
          order: idx,
        }));
        return { routines, items: [...remaining, ...inserted] };
      });
      return destination;
    },
    [nextId]
  );

  const applyPresetAdd = useCallback(
    (preset: PresetRoutine, targetRoutine?: string) => {
      const destination = targetRoutine?.trim() || preset.name;
      const routineId = nextId("local-routine");
      const itemIds = preset.items.map(() => nextId("local-item"));
      setState((prev) => {
        const exists = prev.routines.some(
          (r) => r.name.toLowerCase() === destination.toLowerCase()
        );
        const routines = exists
          ? prev.routines
          : [...prev.routines, { _id: routineId, name: destination }];
        const current = prev.items.filter(
          (it) => it.routine.toLowerCase() === destination.toLowerCase()
        );
        const existingNames = new Set(
          current.map((it) => it.name.toLowerCase().trim())
        );
        let order = current.reduce((m, it) => Math.max(m, it.order), -1);
        const additions: LocalItem[] = [];
        preset.items.forEach((item, idx) => {
          const clean = item.name.trim();
          if (!clean || existingNames.has(clean.toLowerCase())) return;
          order += 1;
          additions.push({
            _id: itemIds[idx],
            routine: destination,
            name: clean,
            isPacked: false,
            order,
          });
        });
        return { routines, items: [...prev.items, ...additions] };
      });
      return destination;
    },
    [nextId]
  );

  const value = useMemo<LocalModeContextValue>(
    () => ({
      isSignedIn,
      user: LOCAL_USER,
      routines: state.routines,
      items: state.items,
      signIn,
      signOut,
      addRoutine,
      renameRoutine,
      deleteRoutine,
      addItem,
      addItemsBatch,
      toggleItem,
      deleteItem,
      resetItems,
      deleteAllItems,
      restoreItems,
      applyPresetReplace,
      applyPresetAdd,
    }),
    [
      isSignedIn,
      state.routines,
      state.items,
      signIn,
      signOut,
      addRoutine,
      renameRoutine,
      deleteRoutine,
      addItem,
      addItemsBatch,
      toggleItem,
      deleteItem,
      resetItems,
      deleteAllItems,
      restoreItems,
      applyPresetReplace,
      applyPresetAdd,
    ]
  );

  return (
    <LocalModeContext.Provider value={value}>
      {children}
    </LocalModeContext.Provider>
  );
}

export function useLocalMode() {
  const ctx = useContext(LocalModeContext);
  if (!ctx) {
    throw new Error("useLocalMode must be used within LocalModeProvider");
  }
  return ctx;
}

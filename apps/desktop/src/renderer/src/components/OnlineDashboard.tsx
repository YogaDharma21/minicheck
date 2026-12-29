import { useEffect, useState, useMemo, useCallback } from "react";
import { useMutation, useQuery } from "convex/react";
import { useClerk, useUser } from "@clerk/clerk-react";
import { api, type Id } from "@minicheck/convex";
import type { ParsedItem, PresetRoutine } from "@minicheck/presets";
import {
  ZenDashboardView,
  type RestorableZenItem,
  type ZenItem,
  type ZenRoutine,
  type ZenUserProfile,
} from "@/components/ZenDashboardView";

interface OnlineDashboardProps {
  profileOpen: boolean;
  onProfileOpenChange: (open: boolean) => void;
}

function getInitials(name: string, email?: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && email.length >= 2) {
    return email.slice(0, 2).toUpperCase();
  }
  return "AC";
}

export function OnlineDashboard({
  profileOpen,
  onProfileOpenChange,
}: OnlineDashboardProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [selectedRoutine, setSelectedRoutine] = useState<string>("");

  const ensureInitialized = useMutation(api.minicheck.ensureInitialized);
  const addRoutine = useMutation(api.minicheck.addRoutine);
  const updateRoutine = useMutation(api.minicheck.updateRoutine);
  const deleteRoutine = useMutation(api.minicheck.deleteRoutine);
  const addItem = useMutation(api.minicheck.addItem);
  const addItemsBatch = useMutation(api.minicheck.addItemsBatch);
  const applyPreset = useMutation(api.minicheck.applyPreset);
  const toggleItem = useMutation(api.minicheck.toggleItem);
  const deleteItem = useMutation(api.minicheck.deleteItem);
  const resetItems = useMutation(api.minicheck.resetItems);
  const deleteAllItems = useMutation(api.minicheck.deleteAllItems);
  const restoreItems = useMutation(api.minicheck.restoreItems);

  const customRoutines = useQuery(api.minicheck.listRoutines);
  const isLoadingRoutines = customRoutines === undefined;
  const routinesList = useMemo(() => customRoutines ?? [], [customRoutines]);

  const currentRoutineObj =
    routinesList.find((r) => r.name === selectedRoutine) ||
    routinesList[0] ||
    null;
  const effectiveRoutine = currentRoutineObj ? currentRoutineObj.name : "";

  const rawItems = useQuery(
    api.minicheck.listItems,
    effectiveRoutine ? { routine: effectiveRoutine } : "skip"
  );
  const isLoadingItems = effectiveRoutine ? rawItems === undefined : false;
  const items = useMemo(() => rawItems ?? [], [rawItems]);

  useEffect(() => {
    void ensureInitialized();
  }, [ensureInitialized]);

  const zenRoutines = useMemo<ZenRoutine[]>(
    () =>
      routinesList.map((r) => ({
        id: r._id,
        name: r.name,
        icon: r.icon,
        order: r.order,
      })),
    [routinesList]
  );

  const zenItems = useMemo<ZenItem[]>(
    () =>
      items.map((i) => ({
        id: i._id,
        routine: i.routine,
        name: i.name,
        isPacked: i.isPacked,
        order: i.order,
      })),
    [items]
  );

  const userProfile = useMemo<ZenUserProfile>(() => {
    const email = user?.primaryEmailAddress?.emailAddress;
    const name = user?.fullName || user?.firstName || email || "Account";
    return {
      name,
      email,
      initials: getInitials(name, email),
      isLocal: false,
    };
  }, [user]);

  const handleCreateRoutine = useCallback(
    async (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const existing = routinesList.find(
        (r) => r.name.toLowerCase().trim() === clean.toLowerCase()
      );
      if (existing) {
        setSelectedRoutine(existing.name);
        return;
      }
      await addRoutine({ name: clean, icon: "tag" });
      setSelectedRoutine(clean);
    },
    [routinesList, addRoutine]
  );

  const handleRenameRoutine = useCallback(
    async (id: string, name: string, icon: string) => {
      const existing = routinesList.find((r) => r._id === id);
      await updateRoutine({
        id: id as Id<"routines">,
        name,
        icon,
        ...(existing?.autoResetTime !== undefined
          ? { autoResetTime: existing.autoResetTime }
          : {}),
        ...(existing?.autoResetDays !== undefined
          ? { autoResetDays: existing.autoResetDays }
          : {}),
      });
      setSelectedRoutine(name);
    },
    [routinesList, updateRoutine]
  );

  const handleDeleteRoutine = useCallback(
    async (id: string) => {
      await deleteRoutine({ id: id as Id<"routines"> });
      setSelectedRoutine("");
    },
    [deleteRoutine]
  );

  const handleToggleItem = useCallback(
    async (id: string, nextPacked: boolean) => {
      await toggleItem({ id: id as Id<"items">, isPacked: nextPacked });
    },
    [toggleItem]
  );

  const handleAddItems = useCallback(
    async (routineName: string, parsedItems: ParsedItem[]) => {
      if (parsedItems.length === 1) {
        await addItem({ routine: routineName, name: parsedItems[0].name });
        return;
      }
      await addItemsBatch({
        routine: routineName,
        items: parsedItems.map((item) => ({ name: item.name })),
      });
    },
    [addItem, addItemsBatch]
  );

  const handleDeleteItem = useCallback(
    async (id: string) => {
      await deleteItem({ id: id as Id<"items"> });
    },
    [deleteItem]
  );

  const handleUncheckAll = useCallback(
    async (routineName: string) => {
      await resetItems({ routine: routineName });
    },
    [resetItems]
  );

  const handleClearList = useCallback(
    async (routineName: string) => {
      await deleteAllItems({ routine: routineName });
    },
    [deleteAllItems]
  );

  const handleRestoreItems = useCallback(
    async (restorable: RestorableZenItem[]) => {
      await restoreItems({
        items: restorable.map((item) => ({
          routine: item.routine,
          name: item.name,
          isPacked: item.isPacked,
          ...(item.order !== undefined ? { order: item.order } : {}),
        })),
      });
    },
    [restoreItems]
  );

  const handleRestoreDeletedList = useCallback(
    async (name: string, icon: string, restorable: RestorableZenItem[]) => {
      await addRoutine({ name, icon });
      if (restorable.length > 0) {
        await restoreItems({
          items: restorable.map((item) => ({
            routine: name,
            name: item.name,
            isPacked: item.isPacked,
            ...(item.order !== undefined ? { order: item.order } : {}),
          })),
        });
      }
      setSelectedRoutine(name);
    },
    [addRoutine, restoreItems]
  );

  const handleApplyPresetReplace = useCallback(
    async (preset: PresetRoutine, targetRoutineName: string) => {
      if (targetRoutineName) {
        const backup = items
          .filter((item) => item.routine === targetRoutineName)
          .map((item) => ({
            routine: item.routine,
            name: item.name,
            isPacked: item.isPacked,
            ...(item.emoji !== undefined ? { emoji: item.emoji } : {}),
            ...(item.quantity !== undefined ? { quantity: item.quantity } : {}),
            ...(item.locationNote !== undefined
              ? { locationNote: item.locationNote }
              : {}),
            ...(item.order !== undefined ? { order: item.order } : {}),
          }));
        await deleteAllItems({ routine: targetRoutineName });
        try {
          const res = await applyPreset({
            name: preset.name,
            icon: preset.icon,
            items: preset.items.map((item) => ({ name: item.name })),
            targetRoutine: targetRoutineName,
          });
          if (res?.routineName) setSelectedRoutine(res.routineName);
        } catch (err) {
          if (backup.length > 0) {
            await restoreItems({ items: backup }).catch(() => undefined);
          }
          throw err;
        }
        return;
      }
      const res = await applyPreset({
        name: preset.name,
        icon: preset.icon,
        items: preset.items.map((item) => ({ name: item.name })),
      });
      if (res?.routineName) setSelectedRoutine(res.routineName);
    },
    [items, deleteAllItems, applyPreset, restoreItems]
  );

  const handleApplyPresetAdd = useCallback(
    async (preset: PresetRoutine, targetRoutineName: string) => {
      const res = await applyPreset({
        name: preset.name,
        icon: preset.icon,
        items: preset.items.map((item) => ({ name: item.name })),
        targetRoutine: targetRoutineName || undefined,
      });
      if (res?.routineName) setSelectedRoutine(res.routineName);
    },
    [applyPreset]
  );

  const handleSignOut = useCallback(() => {
    void signOut();
  }, [signOut]);

  return (
    <ZenDashboardView
      routines={zenRoutines}
      activeRoutineName={effectiveRoutine}
      items={zenItems}
      isLoadingRoutines={isLoadingRoutines}
      isLoadingItems={isLoadingItems}
      userProfile={userProfile}
      profileOpen={profileOpen}
      onProfileOpenChange={onProfileOpenChange}
      onSignOut={handleSignOut}
      onSelectRoutine={setSelectedRoutine}
      onCreateRoutine={handleCreateRoutine}
      onRenameRoutine={handleRenameRoutine}
      onDeleteRoutine={handleDeleteRoutine}
      onToggleItem={handleToggleItem}
      onAddItems={handleAddItems}
      onDeleteItem={handleDeleteItem}
      onUncheckAll={handleUncheckAll}
      onClearList={handleClearList}
      onRestoreItems={handleRestoreItems}
      onRestoreDeletedList={handleRestoreDeletedList}
      onApplyPresetReplace={handleApplyPresetReplace}
      onApplyPresetAdd={handleApplyPresetAdd}
    />
  );
}

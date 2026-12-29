import { useMemo, useCallback } from "react";
import type { ParsedItem, PresetRoutine } from "@minicheck/presets";
import {
  isOnlineBackendConfigured,
  useOfflineData,
} from "@/components/ConvexClientProvider";
import { OnlineDashboard } from "@/components/OnlineDashboard";
import {
  ZenDashboardView,
  type RestorableZenItem,
  type ZenItem,
  type ZenRoutine,
} from "@/components/ZenDashboardView";

interface DashboardProps {
  profileOpen: boolean;
  onProfileOpenChange: (open: boolean) => void;
  onSignOut?: () => void;
}

export function Dashboard({
  profileOpen,
  onProfileOpenChange,
  onSignOut,
}: DashboardProps) {
  if (isOnlineBackendConfigured) {
    return (
      <OnlineDashboard
        profileOpen={profileOpen}
        onProfileOpenChange={onProfileOpenChange}
      />
    );
  }
  return (
    <OfflineDashboard
      profileOpen={profileOpen}
      onProfileOpenChange={onProfileOpenChange}
      onSignOut={onSignOut}
    />
  );
}

function OfflineDashboard({
  profileOpen,
  onProfileOpenChange,
  onSignOut,
}: DashboardProps) {
  const { db, userId, routines, items, activeRoutine, setActiveRoutine } =
    useOfflineData();

  const zenRoutines = useMemo<ZenRoutine[]>(
    () =>
      routines.map((r) => ({
        id: r._id,
        name: r.name,
        icon: r.icon,
        order: r.order,
      })),
    [routines]
  );

  const zenItems = useMemo<ZenItem[]>(
    () =>
      items.map((i) => ({
        id: i._id,
        routine: i.routine,
        name: i.name,
        isPacked: i.isPacked,
        emoji: i.emoji,
        quantity: i.quantity,
        locationNote: i.locationNote,
        order: i.order,
      })),
    [items]
  );

  const handleCreateRoutine = useCallback(
    async (name: string) => {
      await db.addRoutine(userId, { name, icon: "tag" });
      setActiveRoutine(name);
    },
    [db, userId, setActiveRoutine]
  );

  const handleRenameRoutine = useCallback(
    async (id: string, name: string, icon: string) => {
      await db.updateRoutine(userId, { id, name, icon });
      setActiveRoutine(name);
    },
    [db, userId, setActiveRoutine]
  );

  const handleDeleteRoutine = useCallback(
    async (id: string) => {
      await db.deleteRoutine(userId, id);
    },
    [db, userId]
  );

  const handleToggleItem = useCallback(
    async (id: string, nextPacked: boolean) => {
      await db.toggleItem(userId, id, nextPacked);
    },
    [db, userId]
  );

  const handleAddItems = useCallback(
    async (routineName: string, parsedItems: ParsedItem[]) => {
      if (parsedItems.length === 1) {
        const single = parsedItems[0];
        await db.addItem(userId, {
          routine: routineName,
          name: single.name,
        });
        return;
      }
      await db.addItemsBatch(
        userId,
        routineName,
        parsedItems.map((item) => ({ name: item.name }))
      );
    },
    [db, userId]
  );

  const handleDeleteItem = useCallback(
    async (id: string) => {
      await db.deleteItem(userId, id);
    },
    [db, userId]
  );

  const handleUncheckAll = useCallback(
    async (routineName: string) => {
      await db.resetItems(userId, routineName);
    },
    [db, userId]
  );

  const handleClearList = useCallback(
    async (routineName: string) => {
      await db.deleteAllItems(userId, routineName);
    },
    [db, userId]
  );

  const handleRestoreItems = useCallback(
    async (restorable: RestorableZenItem[]) => {
      await db.restoreItems(
        userId,
        restorable.map((item) => ({
          routine: item.routine,
          name: item.name,
          isPacked: item.isPacked,
          order: item.order,
        }))
      );
    },
    [db, userId]
  );

  const handleRestoreDeletedList = useCallback(
    async (name: string, icon: string, restorable: RestorableZenItem[]) => {
      await db.addRoutine(userId, { name, icon });
      if (restorable.length > 0) {
        await db.restoreItems(
          userId,
          restorable.map((item) => ({
            routine: name,
            name: item.name,
            isPacked: item.isPacked,
            order: item.order,
          }))
        );
      }
      setActiveRoutine(name);
    },
    [db, userId, setActiveRoutine]
  );

  const handleApplyPresetReplace = useCallback(
    async (preset: PresetRoutine, targetRoutineName: string) => {
      if (targetRoutineName) {
        await db.deleteAllItems(userId, targetRoutineName);
        const res = await db.applyPreset(userId, {
          name: preset.name,
          icon: preset.icon,
          items: preset.items.map((item) => ({ name: item.name })),
          targetRoutine: targetRoutineName,
        });
        setActiveRoutine(res.routineName);
        return;
      }
      const res = await db.applyPreset(userId, {
        name: preset.name,
        icon: preset.icon,
        items: preset.items.map((item) => ({ name: item.name })),
      });
      setActiveRoutine(res.routineName);
    },
    [db, userId, setActiveRoutine]
  );

  const handleApplyPresetAdd = useCallback(
    async (preset: PresetRoutine, targetRoutineName: string) => {
      const res = await db.applyPreset(userId, {
        name: preset.name,
        icon: preset.icon,
        items: preset.items.map((item) => ({ name: item.name })),
        targetRoutine: targetRoutineName || undefined,
      });
      setActiveRoutine(res.routineName);
    },
    [db, userId, setActiveRoutine]
  );

  return (
    <ZenDashboardView
      routines={zenRoutines}
      activeRoutineName={activeRoutine}
      items={zenItems}
      userProfile={{
        name: "Local workspace",
        initials: "LC",
        isLocal: true,
      }}
      profileOpen={profileOpen}
      onProfileOpenChange={onProfileOpenChange}
      onSignOut={onSignOut}
      onSelectRoutine={setActiveRoutine}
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

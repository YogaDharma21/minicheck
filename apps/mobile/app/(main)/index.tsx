import React, { useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api, type Id } from "@minicheck/convex";
import type { PresetRoutine } from "@minicheck/presets";
import {
  ZenMainView,
  type RestorableItem,
} from "../../components/ZenMainView";
import type { RoutineItem } from "../../components/RoutineSwitcher";
import type { ItemData } from "../../components/ChecklistItem";
import { convex, isOnlineBackendConfigured } from "../../lib/convex";
import { useLocalMode } from "../../lib/local-mode";

function OnlineMainScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { user } = useUser();

  const [selectedRoutine, setSelectedRoutine] = useState("");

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

  const rawRoutines = useQuery(api.minicheck.listRoutines);
  const isRoutinesLoading = rawRoutines === undefined;

  const routines: RoutineItem<Id<"routines">>[] = (rawRoutines ?? []).map(
    (r) => ({
      _id: r._id,
      name: r.name,
      icon: r.icon,
    })
  );

  const activeRoutine =
    routines.find((r) => r.name === selectedRoutine) ?? routines[0] ?? null;
  const effectiveRoutine = activeRoutine?.name ?? "";

  const rawItems = useQuery(
    api.minicheck.listItems,
    effectiveRoutine ? { routine: effectiveRoutine } : "skip"
  );
  const isItemsLoading = effectiveRoutine ? rawItems === undefined : false;

  const items: ItemData<Id<"items">>[] = (rawItems ?? []).map((item) => ({
    _id: item._id,
    routine: item.routine,
    name: item.name,
    isPacked: item.isPacked,
    order: item.order,
  }));

  const handleToggleItem = async (id: Id<"items">, nextPacked: boolean) => {
    try {
      await toggleItem({ id, isPacked: nextPacked });
    } catch (err) {
      console.error("Failed to toggle item", err);
    }
  };

  const handleRemoveItem = async (item: ItemData<Id<"items">>) => {
    await deleteItem({ id: item._id });
  };

  const handleAddItem = async (name: string) => {
    if (!effectiveRoutine) return;
    try {
      await addItem({ routine: effectiveRoutine, name });
    } catch (err) {
      console.error("Failed to add item", err);
    }
  };

  const handleAddItemsBatch = async (names: string[]) => {
    if (!effectiveRoutine || names.length === 0) return;
    try {
      await addItemsBatch({
        routine: effectiveRoutine,
        items: names.map((name) => ({ name })),
      });
    } catch (err) {
      console.error("Failed to add items", err);
    }
  };

  const handleCreateRoutine = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existing = routines.find(
      (r) => r.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setSelectedRoutine(existing.name);
      return;
    }
    try {
      await addRoutine({ name: trimmed, icon: "tag" });
      setSelectedRoutine(trimmed);
    } catch (err) {
      console.error("Failed to create list", err);
    }
  };

  const handleRenameRoutine = async (id: Id<"routines">, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const target = rawRoutines?.find((r) => r._id === id);
    if (!target || target.name === trimmed) return;
    const duplicate = (rawRoutines ?? []).some(
      (r) => r._id !== id && r.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return;
    try {
      await updateRoutine({
        id,
        name: trimmed,
        icon: target.icon || "tag",
        ...(target.autoResetTime !== undefined
          ? { autoResetTime: target.autoResetTime }
          : {}),
        ...(target.autoResetDays !== undefined
          ? { autoResetDays: target.autoResetDays }
          : {}),
      });
      if (effectiveRoutine === target.name) {
        setSelectedRoutine(trimmed);
      }
    } catch (err) {
      console.error("Failed to rename list", err);
    }
  };

  const handleDeleteRoutine = async (id: Id<"routines">) => {
    const target = routines.find((r) => r._id === id);
    if (!target || routines.length <= 1) return undefined;
    try {
      await deleteRoutine({ id });
      const remaining = routines.filter((r) => r._id !== id);
      if (effectiveRoutine === target.name) {
        setSelectedRoutine(remaining[0]?.name ?? "");
      }
      return target.name;
    } catch (err) {
      console.error("Failed to delete list", err);
      return undefined;
    }
  };

  const handleUncheckAll = async () => {
    if (!effectiveRoutine) return;
    try {
      await resetItems({ routine: effectiveRoutine });
    } catch (err) {
      console.error("Failed to uncheck all", err);
    }
  };

  const handleClearList = async () => {
    if (!effectiveRoutine) return;
    await deleteAllItems({ routine: effectiveRoutine });
  };

  const handleRestoreItems = async (backup: RestorableItem[]) => {
    if (backup.length === 0) return;
    await restoreItems({
      items: backup.map((item) => ({
        routine: item.routine,
        name: item.name,
        isPacked: item.isPacked,
        ...(item.order !== undefined ? { order: item.order } : {}),
      })),
    });
  };

  const handleReplacePreset = async (preset: PresetRoutine) => {
    const snapshot = (rawItems ?? []).map((item) => ({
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
    if (effectiveRoutine) {
      await deleteAllItems({ routine: effectiveRoutine });
    }
    try {
      const res = await applyPreset({
        name: preset.name,
        icon: preset.icon,
        items: preset.items.map((item) => ({ name: item.name })),
        ...(effectiveRoutine ? { targetRoutine: effectiveRoutine } : {}),
      });
      if (res?.routineName) {
        setSelectedRoutine(res.routineName);
      }
    } catch (err) {
      if (snapshot.length > 0) {
        try {
          await restoreItems({ items: snapshot });
        } catch (restoreErr) {
          console.error(
            "Failed to restore items after preset error",
            restoreErr
          );
        }
      }
      throw err;
    }
  };

  const handleAddPreset = async (preset: PresetRoutine) => {
    const res = await applyPreset({
      name: preset.name,
      icon: preset.icon,
      items: preset.items.map((item) => ({ name: item.name })),
      ...(effectiveRoutine ? { targetRoutine: effectiveRoutine } : {}),
    });
    if (res?.routineName) {
      setSelectedRoutine(res.routineName);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace("/(auth)/sign-in");
    } catch (err) {
      console.error("Sign out error", err);
    }
  };

  return (
    <ZenMainView
      user={user}
      routines={routines}
      selectedRoutine={effectiveRoutine}
      onSelectRoutine={setSelectedRoutine}
      items={items}
      isLoading={isRoutinesLoading || isItemsLoading}
      onToggleItem={handleToggleItem}
      onRemoveItem={handleRemoveItem}
      onAddItem={handleAddItem}
      onAddItemsBatch={handleAddItemsBatch}
      onCreateRoutine={handleCreateRoutine}
      onRenameRoutine={handleRenameRoutine}
      onDeleteRoutine={handleDeleteRoutine}
      onUncheckAll={handleUncheckAll}
      onClearList={handleClearList}
      onRestoreItems={handleRestoreItems}
      onReplacePreset={handleReplacePreset}
      onAddPreset={handleAddPreset}
      onSignOut={handleSignOut}
    />
  );
}

function LocalMainScreen() {
  const router = useRouter();
  const local = useLocalMode();
  const [selectedRoutine, setSelectedRoutine] = useState(
    local.routines[0]?.name ?? ""
  );

  const activeRoutine =
    local.routines.find((r) => r.name === selectedRoutine) ??
    local.routines[0] ??
    null;
  const effectiveRoutine = activeRoutine?.name ?? "";

  const visibleListItems = local.items
    .filter((item) => item.routine === effectiveRoutine)
    .sort((a, b) => a.order - b.order);

  const handleCreateRoutine = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existing = local.routines.find(
      (r) => r.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setSelectedRoutine(existing.name);
      return;
    }
    const created = local.addRoutine(trimmed);
    if (created) {
      setSelectedRoutine(created);
    }
  };

  const handleRenameRoutine = (id: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const target = local.routines.find((r) => r._id === id);
    if (!target || target.name === trimmed) return;
    const duplicate = local.routines.some(
      (r) => r._id !== id && r.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return;
    local.renameRoutine(id, trimmed);
    if (effectiveRoutine === target.name) {
      setSelectedRoutine(trimmed);
    }
  };

  const handleDeleteRoutine = (id: string) => {
    const target = local.routines.find((r) => r._id === id);
    const deletedName = local.deleteRoutine(id);
    if (deletedName && target && effectiveRoutine === target.name) {
      const remaining = local.routines.filter((r) => r._id !== id);
      setSelectedRoutine(remaining[0]?.name ?? "");
    }
    return deletedName;
  };

  const handleReplacePreset = (preset: PresetRoutine) => {
    const next = local.applyPresetReplace(
      preset,
      effectiveRoutine || undefined
    );
    setSelectedRoutine(next);
  };

  const handleAddPreset = (preset: PresetRoutine) => {
    const next = local.applyPresetAdd(preset, effectiveRoutine || undefined);
    setSelectedRoutine(next);
  };

  const handleSignOut = () => {
    local.signOut();
    router.replace("/(auth)/sign-in");
  };

  return (
    <ZenMainView
      user={local.user}
      routines={local.routines}
      selectedRoutine={effectiveRoutine}
      onSelectRoutine={setSelectedRoutine}
      items={visibleListItems}
      isLoading={false}
      onToggleItem={local.toggleItem}
      onRemoveItem={(item) => local.deleteItem(item._id)}
      onAddItem={(name) => local.addItem(effectiveRoutine, name)}
      onAddItemsBatch={(names) => local.addItemsBatch(effectiveRoutine, names)}
      onCreateRoutine={handleCreateRoutine}
      onRenameRoutine={handleRenameRoutine}
      onDeleteRoutine={handleDeleteRoutine}
      onUncheckAll={() => local.resetItems(effectiveRoutine)}
      onClearList={() => local.deleteAllItems(effectiveRoutine)}
      onRestoreItems={local.restoreItems}
      onReplacePreset={handleReplacePreset}
      onAddPreset={handleAddPreset}
      onSignOut={handleSignOut}
    />
  );
}

export default function DashboardScreen() {
  if (isOnlineBackendConfigured && convex) {
    return <OnlineMainScreen />;
  }
  return <LocalMainScreen />;
}

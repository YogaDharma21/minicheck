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
    try {
      await deleteItem({ id: item._id });
    } catch (err) {
      console.error("Failed to remove item", err);
    }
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
    try {
      await addRoutine({ name, icon: "tag" });
      setSelectedRoutine(name);
    } catch (err) {
      console.error("Failed to create list", err);
    }
  };

  const handleRenameRoutine = async (id: Id<"routines">, newName: string) => {
    const target = routines.find((r) => r._id === id);
    if (!target) return;
    try {
      await updateRoutine({
        id,
        name: newName,
        icon: target.icon || "tag",
      });
      if (effectiveRoutine === target.name) {
        setSelectedRoutine(newName);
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
    try {
      await deleteAllItems({ routine: effectiveRoutine });
    } catch (err) {
      console.error("Failed to clear list", err);
    }
  };

  const handleRestoreItems = async (backup: RestorableItem[]) => {
    if (backup.length === 0) return;
    try {
      await restoreItems({
        items: backup.map((item) => ({
          routine: item.routine,
          name: item.name,
          isPacked: item.isPacked,
          ...(item.order !== undefined ? { order: item.order } : {}),
        })),
      });
    } catch (err) {
      console.error("Failed to restore items", err);
    }
  };

  const handleReplacePreset = async (preset: PresetRoutine) => {
    if (effectiveRoutine) {
      await deleteAllItems({ routine: effectiveRoutine });
    }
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
    const created = local.addRoutine(name);
    if (created) {
      setSelectedRoutine(created);
    }
  };

  const handleRenameRoutine = (id: string, newName: string) => {
    const target = local.routines.find((r) => r._id === id);
    local.renameRoutine(id, newName);
    if (target && effectiveRoutine === target.name) {
      setSelectedRoutine(newName);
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

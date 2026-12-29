import React, { useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import type { PresetRoutine } from "@minicheck/presets";
import {
  palette,
  radii,
  spacing,
  typography,
} from "../constants/theme";
import { BrandMark } from "./BrandMark";
import { RoutineSwitcher, type RoutineItem } from "./RoutineSwitcher";
import { ProgressCard } from "./ProgressCard";
import { ChecklistItem, type ItemData } from "./ChecklistItem";
import { AddItemForm } from "./AddItemForm";
import { FilterTabs, type FilterType } from "./FilterTabs";
import { MenuModal } from "./MenuModal";
import { SmartPresetsModal } from "./SmartPresetsModal";
import { NewDestinationModal } from "./NewDestinationModal";
import { RoutineSettingsModal } from "./RoutineSettingsModal";
import { ConfirmModal } from "./ConfirmModal";
import {
  UserProfileModal,
  getProfileInitials,
  type ProfileUser,
} from "./UserProfileModal";
import { UndoToast } from "./UndoToast";

export interface RestorableItem {
  routine: string;
  name: string;
  isPacked: boolean;
  order?: number;
}

interface ZenMainViewProps<
  TRoutineId extends string = string,
  TItemId extends string = string,
> {
  user: ProfileUser | null | undefined;
  routines: RoutineItem<TRoutineId>[];
  selectedRoutine: string;
  onSelectRoutine: (name: string) => void;
  items: ItemData<TItemId>[];
  isLoading: boolean;
  onToggleItem: (id: TItemId, nextPacked: boolean) => Promise<void> | void;
  onRemoveItem: (item: ItemData<TItemId>) => Promise<void> | void;
  onAddItem: (name: string) => Promise<void> | void;
  onAddItemsBatch: (names: string[]) => Promise<void> | void;
  onCreateRoutine: (name: string) => Promise<void> | void;
  onRenameRoutine: (id: TRoutineId, newName: string) => Promise<void> | void;
  onDeleteRoutine: (id: TRoutineId) => Promise<string | undefined> | string | undefined;
  onUncheckAll: () => Promise<void> | void;
  onClearList: (backup: RestorableItem[]) => Promise<void> | void;
  onRestoreItems: (backup: RestorableItem[]) => Promise<void> | void;
  onReplacePreset: (preset: PresetRoutine) => Promise<void> | void;
  onAddPreset: (preset: PresetRoutine) => Promise<void> | void;
  onSignOut: () => Promise<void> | void;
}

const SKELETON_WIDTHS = [140, 184, 112, 160, 128] as const;

export function ZenMainView<
  TRoutineId extends string = string,
  TItemId extends string = string,
>({
  user,
  routines,
  selectedRoutine,
  onSelectRoutine,
  items,
  isLoading,
  onToggleItem,
  onRemoveItem,
  onAddItem,
  onAddItemsBatch,
  onCreateRoutine,
  onRenameRoutine,
  onDeleteRoutine,
  onUncheckAll,
  onClearList,
  onRestoreItems,
  onReplacePreset,
  onAddPreset,
  onSignOut,
}: ZenMainViewProps<TRoutineId, TItemId>) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [avatarError, setAvatarError] = useState(false);

  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const undoIdRef = useRef(0);
  const [undoToast, setUndoToast] = useState<{
    id: number;
    message: string;
    items: RestorableItem[];
  } | null>(null);

  const showUndoToast = (message: string, toastItems: RestorableItem[]) => {
    undoIdRef.current += 1;
    setUndoToast({ id: undoIdRef.current, message, items: toastItems });
  };

  const activeRoutine =
    routines.find((routine) => routine.name === selectedRoutine) ??
    routines[0] ??
    null;

  const totalItems = items.length;
  const packedItems = items.filter((item) => item.isPacked).length;

  const visibleItems = items.filter((item) => {
    if (filter === "left") return !item.isPacked;
    if (filter === "done") return item.isPacked;
    return true;
  });

  const initials = getProfileInitials(user);

  const handleToggle = (id: TItemId, currentPacked: boolean) => {
    const nextPacked = !currentPacked;
    if (Platform.OS !== "web") {
      try {
        if (nextPacked && packedItems + 1 === totalItems && totalItems > 0) {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
        } else if (nextPacked) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      } catch {
        // ignore unsupported haptic environment
      }
    }
    void onToggleItem(id, nextPacked);
  };

  const handleRemove = async (id: TItemId) => {
    const target = items.find((item) => item._id === id);
    if (!target) return;
    const backup: RestorableItem = {
      routine: target.routine,
      name: target.name,
      isPacked: target.isPacked,
      order: target.order,
    };
    try {
      await onRemoveItem(target);
      showUndoToast(`Removed ${target.name}`, [backup]);
    } catch (err) {
      console.error("Failed to remove item", err);
    }
  };

  const handleDeleteRoutine = async (id: TRoutineId) => {
    if (routines.length <= 1) return;
    const deletedName = await onDeleteRoutine(id);
    if (deletedName) {
      showUndoToast(`Deleted ${deletedName}`, []);
    }
  };

  const handleConfirmClear = async () => {
    if (!activeRoutine || items.length === 0) return;
    const routineName = activeRoutine.name;
    const backup: RestorableItem[] = items.map((item) => ({
      routine: item.routine,
      name: item.name,
      isPacked: item.isPacked,
      order: item.order,
    }));
    try {
      await onClearList(backup);
      showUndoToast(`Cleared ${routineName}`, backup);
    } catch (err) {
      console.error("Failed to clear list", err);
    }
  };

  const handleUndo = async () => {
    if (!undoToast || undoToast.items.length === 0) return;
    const prevToast = undoToast;
    setUndoToast(null);
    try {
      await onRestoreItems(prevToast.items);
    } catch (err) {
      console.error("Failed to restore items", err);
      setUndoToast((current) => current ?? prevToast);
    }
  };

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <BrandMark size="sm" />
            <Text style={typography.brand}>MiniCheck</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profile"
            onPress={() => setShowProfileModal(true)}
            style={({ pressed }) => [
              styles.avatarHit,
              pressed && styles.pressed,
            ]}
          >
            {user?.imageUrl && !avatarError ? (
              <Image
                source={{ uri: user.imageUrl }}
                style={styles.avatarImage}
                onError={() => setAvatarError(true)}
              />
            ) : (
              <View style={styles.avatarCircle}>
                <Text style={typography.avatar}>{initials}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <RoutineSwitcher
            routines={routines}
            selectedRoutine={activeRoutine?.name ?? ""}
            onSelectRoutine={onSelectRoutine}
            onAddRoutine={() => setShowNewListModal(true)}
          />

          <ProgressCard
            title={activeRoutine?.name ?? "MiniCheck"}
            totalItems={totalItems}
            packedItems={packedItems}
            onOpenMenu={() => setShowMenuModal(true)}
          />

          {isLoading ? (
            <View accessibilityLabel="Loading">
              {SKELETON_WIDTHS.map((width) => (
                <View key={width} style={styles.skelRow}>
                  <View style={styles.skelSq} />
                  <View style={[styles.skelBar, { width }]} />
                </View>
              ))}
            </View>
          ) : totalItems === 0 ? (
            <View style={styles.emptyNote}>
              <Text style={styles.emptyCopy}>Nothing here yet.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowPresetsModal(true)}
                style={({ pressed }) => [
                  styles.emptyLinkHit,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.emptyLink}>Use a preset</Text>
              </Pressable>
            </View>
          ) : visibleItems.length === 0 ? (
            <View style={styles.emptyNote}>
              <Text style={styles.emptyCopy}>
                {filter === "left" ? "All done." : "Nothing done yet."}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setFilter("all")}
                style={({ pressed }) => [
                  styles.emptyLinkHit,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.emptyLink}>Show all</Text>
              </Pressable>
            </View>
          ) : (
            <View>
              {visibleItems.map((item) => (
                <ChecklistItem
                  key={item._id}
                  item={item}
                  onToggle={handleToggle}
                  onRemove={(id) => void handleRemove(id)}
                />
              ))}
            </View>
          )}

          {activeRoutine ? (
            <AddItemForm
              onAddItem={(name) => void onAddItem(name)}
              onAddItemsBatch={(names) => void onAddItemsBatch(names)}
            />
          ) : null}

          <FilterTabs filter={filter} onFilterChange={setFilter} />
        </ScrollView>

        <MenuModal
          visible={showMenuModal}
          onClose={() => setShowMenuModal(false)}
          hasActiveList={Boolean(activeRoutine)}
          hasItems={totalItems > 0}
          canDeleteList={routines.length > 1 && Boolean(activeRoutine)}
          onUncheckAll={() => void onUncheckAll()}
          onOpenPresets={() => setShowPresetsModal(true)}
          onOpenRename={() => setShowRenameModal(true)}
          onOpenClear={() => setShowClearModal(true)}
          onDeleteList={() => {
            if (activeRoutine) {
              void handleDeleteRoutine(activeRoutine._id);
            }
          }}
        />

        <SmartPresetsModal
          visible={showPresetsModal}
          onClose={() => setShowPresetsModal(false)}
          onReplacePreset={onReplacePreset}
          onAddPreset={onAddPreset}
        />

        <NewDestinationModal
          visible={showNewListModal}
          onClose={() => setShowNewListModal(false)}
          onCreate={(name) => void onCreateRoutine(name)}
        />

        <RoutineSettingsModal
          key={
            showRenameModal && activeRoutine
              ? `rename-${activeRoutine._id}`
              : "rename-closed"
          }
          visible={showRenameModal}
          onClose={() => setShowRenameModal(false)}
          routine={activeRoutine}
          canDelete={routines.length > 1}
          onSave={(id, newName) => void onRenameRoutine(id, newName)}
          onDelete={(id) => void handleDeleteRoutine(id)}
        />

        <ConfirmModal
          visible={showClearModal}
          onClose={() => setShowClearModal(false)}
          onConfirm={() => void handleConfirmClear()}
          title="Clear list"
          message={`Remove every item from ${activeRoutine?.name ?? "this list"}.`}
          confirmText="Clear"
          cancelText="Cancel"
        />

        <UserProfileModal
          visible={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          user={user}
          onSignOut={() => void onSignOut()}
        />

        {undoToast ? (
          <UndoToast
            key={undoToast.id}
            message={undoToast.message}
            showUndo={undoToast.items.length > 0}
            onUndo={() => void handleUndo()}
            onDismiss={() =>
              setUndoToast((current) =>
                current?.id === undoToast.id ? null : current
              )
            }
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    backgroundColor: palette.canvas,
  },
  header: {
    height: 52,
    paddingHorizontal: spacing.mdl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.smd,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  avatarHit: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -spacing.xs - 2,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: palette.card,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.mdl,
    paddingTop: spacing.xs,
    paddingBottom: 96,
  },
  emptyNote: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.smd,
    flexWrap: "wrap",
    borderBottomWidth: 1,
    borderBottomColor: palette.borderSubtle,
  },
  emptyCopy: {
    ...typography.bodyMuted,
    color: palette.fgSubtle,
  },
  emptyLinkHit: {
    minHeight: 44,
    justifyContent: "center",
  },
  emptyLink: {
    ...typography.control,
    color: palette.fgMuted,
  },
  skelRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderSubtle,
  },
  skelSq: {
    width: 18,
    height: 18,
    borderRadius: radii.check,
    borderCurve: "continuous",
    backgroundColor: palette.card,
  },
  skelBar: {
    height: 12,
    borderRadius: radii.micro,
    borderCurve: "continuous",
    backgroundColor: palette.card,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }],
  },
});

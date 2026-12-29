import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SMART_PRESETS, type PresetRoutine } from "@minicheck/presets";
import {
  palette,
  radii,
  shadows,
  spacing,
  typography,
} from "../constants/theme";

export interface SmartPresetsModalProps {
  visible: boolean;
  onClose: () => void;
  onReplacePreset: (preset: PresetRoutine) => Promise<void> | void;
  onAddPreset: (preset: PresetRoutine) => Promise<void> | void;
}

export function SmartPresetsModal({
  visible,
  onClose,
  onReplacePreset,
  onAddPreset,
}: SmartPresetsModalProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const runAction = async (
    key: string,
    action: () => Promise<void> | void
  ) => {
    setBusyKey(key);
    try {
      await action();
      onClose();
    } catch (err) {
      console.error("Failed to apply preset", err);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.dialog} onPress={() => {}}>
          <View style={styles.head}>
            <Text style={typography.dialogTitle}>Presets</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.closeBtnPressed,
              ]}
            >
              <Feather name="x" size={16} color={palette.fgSubtle} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            {SMART_PRESETS.map((preset, index) => {
              const replaceKey = `${preset.id}-replace`;
              const addKey = `${preset.id}-add`;
              const isBusy = busyKey !== null;

              return (
                <View
                  key={preset.id}
                  style={[
                    styles.presetRow,
                    index === 0 && styles.presetRowFirst,
                  ]}
                >
                  <View style={styles.presetTop}>
                    <Text style={styles.presetName}>{preset.name}</Text>

                    <View style={styles.presetActions}>
                      <Pressable
                        accessibilityRole="button"
                        disabled={isBusy}
                        onPress={() =>
                          void runAction(replaceKey, () =>
                            onReplacePreset(preset)
                          )
                        }
                        style={({ pressed }) => [
                          styles.textLinkBtn,
                          pressed && styles.pressed,
                          isBusy && styles.disabled,
                        ]}
                      >
                        {busyKey === replaceKey ? (
                          <ActivityIndicator
                            size="small"
                            color={palette.fgMuted}
                          />
                        ) : (
                          <Text style={styles.replaceText}>Replace</Text>
                        )}
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        disabled={isBusy}
                        onPress={() =>
                          void runAction(addKey, () => onAddPreset(preset))
                        }
                        style={({ pressed }) => [
                          styles.addBtn,
                          pressed && styles.addBtnPressed,
                          isBusy && styles.disabled,
                        ]}
                      >
                        {busyKey === addKey ? (
                          <ActivityIndicator size="small" color={palette.fg} />
                        ) : (
                          <Text style={styles.addBtnText}>Add</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>

                  <Text style={styles.presetItems}>
                    {preset.items.map((item) => item.name).join(", ")}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: palette.backdrop,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
  },
  dialog: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "82%",
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.overlay,
    borderCurve: "continuous",
    boxShadow: shadows.overlay,
    overflow: "hidden",
  },
  head: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    paddingLeft: spacing.mdl,
    paddingRight: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnPressed: {
    backgroundColor: palette.surface,
    transform: [{ scale: 0.98 }],
  },
  bodyScroll: {
    flexGrow: 0,
  },
  body: {
    paddingHorizontal: spacing.mdl,
    paddingBottom: spacing.mdl,
  },
  presetRow: {
    paddingVertical: spacing.smd,
    borderTopWidth: 1,
    borderTopColor: palette.borderSubtle,
    gap: spacing.xs,
  },
  presetRowFirst: {
    borderTopWidth: 0,
    paddingTop: spacing.xs,
  },
  presetTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.smd,
  },
  presetName: {
    ...typography.bodyMuted,
    color: palette.fg,
    fontWeight: "500",
    flex: 1,
    minWidth: 0,
  },
  presetActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.smd,
  },
  textLinkBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
  },
  replaceText: {
    ...typography.control,
    color: palette.fgMuted,
  },
  addBtn: {
    minHeight: 44,
    minWidth: 56,
    paddingHorizontal: spacing.smd,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnPressed: {
    backgroundColor: palette.active,
    transform: [{ scale: 0.98 }],
  },
  addBtnText: {
    ...typography.filter,
    color: palette.fg,
  },
  presetItems: {
    ...typography.control,
    color: palette.fgSubtle,
    fontWeight: "400",
  },
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.4,
  },
});

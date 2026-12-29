import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  palette,
  radii,
  shadows,
  spacing,
  typography,
} from "../constants/theme";
import type { RoutineItem } from "./RoutineSwitcher";

interface RoutineSettingsModalProps<TId extends string = string> {
  visible: boolean;
  onClose: () => void;
  routine: RoutineItem<TId> | null;
  canDelete: boolean;
  onSave: (id: TId, newName: string) => void;
  onDelete: (id: TId) => void;
}

export function RoutineSettingsModal<TId extends string = string>({
  visible,
  onClose,
  routine,
  canDelete,
  onSave,
  onDelete,
}: RoutineSettingsModalProps<TId>) {
  const [name, setName] = useState(routine?.name ?? "");

  if (!routine) return null;

  const clean = name.trim();
  const canSave = clean.length > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave(routine._id, clean);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.dialog} onPress={() => {}}>
            <View style={styles.head}>
              <Text style={typography.dialogTitle}>List options</Text>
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

            <View style={styles.body}>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="List name"
                placeholderTextColor={palette.fgSubtle}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSave}
                selectionColor={palette.signal}
                accessibilityLabel="List name"
              />
            </View>

            <View style={styles.foot}>
              <Pressable
                accessibilityRole="button"
                disabled={!canDelete}
                onPress={() => {
                  onClose();
                  onDelete(routine._id);
                }}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  !canDelete && styles.disabled,
                  pressed && canDelete && styles.pressed,
                ]}
              >
                <Text style={styles.deleteText}>Delete list</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={!canSave}
                onPress={handleSave}
                style={({ pressed }) => [
                  styles.saveBtn,
                  !canSave && styles.disabled,
                  pressed && canSave && styles.saveBtnPressed,
                ]}
              >
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
  body: {
    paddingHorizontal: spacing.mdl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  input: {
    height: 44,
    paddingHorizontal: spacing.smd,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.well,
    color: palette.fg,
    fontSize: 14,
    fontWeight: "400",
  },
  foot: {
    paddingHorizontal: spacing.mdl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.smd,
  },
  deleteBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingRight: spacing.sm,
  },
  deleteText: {
    ...typography.control,
    color: palette.err,
  },
  saveBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.signal,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  saveText: {
    ...typography.control,
    color: palette.signalFg,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.35,
  },
});

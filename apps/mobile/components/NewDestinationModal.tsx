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

interface NewDestinationModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
}

export function NewDestinationModal({
  visible,
  onClose,
  onCreate,
}: NewDestinationModalProps) {
  const [name, setName] = useState("");

  const handleClose = () => {
    setName("");
    onClose();
  };

  const handleCreate = () => {
    const clean = name.trim();
    if (!clean) return;
    onCreate(clean);
    setName("");
    onClose();
  };

  const canCreate = name.trim().length > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose}>
          <Pressable style={styles.dialog} onPress={() => {}}>
            <View style={styles.head}>
              <Text style={typography.dialogTitle}>New list</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={handleClose}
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
                placeholder="Weekend"
                placeholderTextColor={palette.fgSubtle}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleCreate}
                selectionColor={palette.signal}
                accessibilityLabel="List name"
              />
            </View>

            <View style={styles.foot}>
              <Pressable
                accessibilityRole="button"
                onPress={handleClose}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={!canCreate}
                onPress={handleCreate}
                style={({ pressed }) => [
                  styles.createBtn,
                  !canCreate && styles.disabled,
                  pressed && canCreate && styles.createBtnPressed,
                ]}
              >
                <Text style={styles.createText}>Create</Text>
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
    justifyContent: "flex-end",
    gap: spacing.smd,
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: "center",
  },
  cancelText: {
    ...typography.control,
    color: palette.fgMuted,
  },
  createBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.signal,
    alignItems: "center",
    justifyContent: "center",
  },
  createBtnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  createText: {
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

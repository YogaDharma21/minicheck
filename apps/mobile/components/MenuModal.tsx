import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  palette,
  radii,
  shadows,
  spacing,
  typography,
} from "../constants/theme";

export interface MenuModalProps {
  visible: boolean;
  onClose: () => void;
  hasActiveList: boolean;
  hasItems: boolean;
  canDeleteList: boolean;
  onUncheckAll: () => void;
  onOpenPresets: () => void;
  onOpenRename: () => void;
  onOpenClear: () => void;
  onDeleteList: () => void;
}

export function MenuModal({
  visible,
  onClose,
  hasActiveList,
  hasItems,
  canDeleteList,
  onUncheckAll,
  onOpenPresets,
  onOpenRename,
  onOpenClear,
  onDeleteList,
}: MenuModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <MenuRow
            label="Uncheck all"
            disabled={!hasItems}
            onPress={() => {
              onClose();
              onUncheckAll();
            }}
          />
          <MenuRow
            label="Presets"
            onPress={() => {
              onClose();
              onOpenPresets();
            }}
          />
          <MenuRow
            label="Rename list"
            disabled={!hasActiveList}
            onPress={() => {
              onClose();
              onOpenRename();
            }}
          />

          <View style={styles.rule} />

          <MenuRow
            label="Clear list"
            disabled={!hasItems}
            onPress={() => {
              onClose();
              onOpenClear();
            }}
          />
          <MenuRow
            label="Delete list"
            danger
            disabled={!canDeleteList}
            onPress={() => {
              onClose();
              onDeleteList();
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

interface MenuRowProps {
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

function MenuRow({ label, danger, disabled, onPress }: MenuRowProps) {
  return (
    <Pressable
      accessibilityRole="menuitem"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        pressed && !disabled && styles.itemPressed,
        disabled && styles.itemDisabled,
      ]}
    >
      <Text
        style={[
          styles.itemText,
          danger && styles.dangerText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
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
  sheet: {
    width: "100%",
    maxWidth: 260,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.overlay,
    borderCurve: "continuous",
    boxShadow: shadows.overlay,
    padding: 6,
  },
  item: {
    minHeight: 44,
    paddingHorizontal: spacing.smd,
    borderRadius: radii.control,
    borderCurve: "continuous",
    justifyContent: "center",
  },
  itemPressed: {
    backgroundColor: palette.surface,
  },
  itemDisabled: {
    opacity: 0.35,
  },
  itemText: {
    ...typography.control,
    color: palette.fgMuted,
    fontWeight: "400",
  },
  dangerText: {
    color: palette.err,
  },
  rule: {
    height: 1,
    backgroundColor: palette.borderSubtle,
    marginVertical: spacing.xs,
    marginHorizontal: 6,
  },
});

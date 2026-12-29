import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { parseMultiItemInput } from "@minicheck/presets";
import { palette, spacing, typography } from "../constants/theme";

interface AddItemFormProps {
  onAddItem: (name: string) => void;
  onAddItemsBatch: (names: string[]) => void;
}

export function AddItemForm({ onAddItem, onAddItemsBatch }: AddItemFormProps) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);

  const parsedNames = useMemo(
    () => parseMultiItemInput(draft).map((item) => item.name),
    [draft]
  );

  const hasSeparator =
    draft.includes(",") || draft.includes(";") || draft.includes("\n");
  const showCount = hasSeparator && parsedNames.length > 1;

  const handleSubmit = () => {
    if (parsedNames.length === 0) return;
    if (parsedNames.length > 1) {
      onAddItemsBatch(parsedNames);
    } else {
      onAddItem(parsedNames[0]);
    }
    setDraft("");
  };

  return (
    <View style={[styles.row, focused && styles.rowFocused]}>
      <View style={styles.plusWrap}>
        <Feather name="plus" size={15} color={palette.fgSubtle} />
      </View>

      <TextInput
        style={styles.input}
        value={draft}
        onChangeText={setDraft}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={handleSubmit}
        placeholder="Add item"
        placeholderTextColor={palette.fgSubtle}
        returnKeyType="done"
        autoCorrect={false}
        autoCapitalize="sentences"
        selectionColor={palette.signal}
        accessibilityLabel="Add item"
      />

      {showCount ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${parsedNames.length} items`}
          onPress={handleSubmit}
          style={({ pressed }) => [
            styles.countBtn,
            pressed && styles.countBtnPressed,
          ]}
        >
          <Text style={typography.monoMeta}>{parsedNames.length} items</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderSubtle,
  },
  rowFocused: {
    borderBottomColor: palette.focusTint,
  },
  plusWrap: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: palette.fg,
    fontSize: 15,
    fontWeight: "400",
    backgroundColor: "transparent",
  },
  countBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingLeft: spacing.sm,
  },
  countBtnPressed: {
    opacity: 0.72,
  },
});

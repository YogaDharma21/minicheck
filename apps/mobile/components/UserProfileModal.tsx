import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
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

export interface ProfileUser {
  fullName?: string | null;
  firstName?: string | null;
  primaryEmailAddress?: { emailAddress: string } | null;
  imageUrl?: string | null;
}

export function getProfileDisplayName(
  user: ProfileUser | null | undefined
): string {
  if (user?.fullName) return user.fullName;
  if (user?.firstName) return user.firstName;
  const email = user?.primaryEmailAddress?.emailAddress;
  if (email) return email.split("@")[0];
  return "MiniCheck User";
}

export function getProfileInitials(
  user: ProfileUser | null | undefined
): string {
  const source = getProfileDisplayName(user).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase() || "MC";
}

export interface UserProfileModalProps {
  visible: boolean;
  onClose: () => void;
  user: ProfileUser | null | undefined;
  onSignOut: () => void;
}

export function UserProfileModal({
  visible,
  onClose,
  user,
  onSignOut,
}: UserProfileModalProps) {
  const [avatarError, setAvatarError] = useState(false);

  const displayName = getProfileDisplayName(user);
  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const initials = getProfileInitials(user);
  const avatarUrl = user?.imageUrl;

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
            <Text style={typography.dialogTitle}>Profile</Text>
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
            <View style={styles.profileWell}>
              {avatarUrl && !avatarError ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatar}
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={typography.avatar}>{initials}</Text>
                </View>
              )}

              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                  {displayName}
                </Text>
                {email ? (
                  <Text style={typography.monoEmail} numberOfLines={1}>
                    {email}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.foot}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeLink,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.closeLinkText}>Close</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onSignOut();
              }}
              style={({ pressed }) => [
                styles.signOutBtn,
                pressed && styles.signOutBtnPressed,
              ]}
            >
              <Text style={typography.control}>Sign out</Text>
            </Pressable>
          </View>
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
  profileWell: {
    backgroundColor: palette.well,
    borderRadius: radii.control,
    borderCurve: "continuous",
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: palette.card,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    ...typography.bodyMuted,
    color: palette.fg,
    fontWeight: "500",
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
  closeLink: {
    minHeight: 44,
    justifyContent: "center",
    paddingRight: spacing.sm,
  },
  closeLinkText: {
    ...typography.control,
    color: palette.fgMuted,
  },
  signOutBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutBtnPressed: {
    backgroundColor: palette.active,
    transform: [{ scale: 0.98 }],
  },
  pressed: {
    opacity: 0.72,
  },
});

import React from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { OnboardingStep } from "@/components/OnboardingStep";
import { useOnboardingStore } from "@/stores/onboarding";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";

export default function PersonalDetails() {
  const router = useRouter();
  const { colors } = useTheme();
  const { name, photoUri, set } = useOnboardingStore();

  const pickPhoto = async () => {
    haptic.tap();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      set({ photoUri: result.assets[0].uri });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <OnboardingStep
        step={1}
        title="First things first"
        subtitle="What should your coach call you?"
        ctaDisabled={name.trim().length === 0}
        onNext={() => router.push("/onboarding/goals")}
      >
        <View style={styles.body}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add profile photo"
            onPress={pickPhoto}
            style={[styles.avatar, { backgroundColor: colors.elevated, borderColor: colors.border }]}
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="camera" size={30} color={colors.textSecondary} />
            )}
            <View style={[styles.avatarBadge, { backgroundColor: colors.primary }]}>
              <Ionicons name="add" size={14} color="#FFF" />
            </View>
          </Pressable>

          <TextInput
            value={name}
            onChangeText={(t) => set({ name: t })}
            placeholder="Your name"
            placeholderTextColor={colors.textSecondary}
            autoFocus
            returnKeyType="done"
            maxLength={30}
            accessibilityLabel="Your name"
            style={[
              styles.input,
              { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          />
        </View>
      </OnboardingStep>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 28, paddingTop: 16 },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: { width: 112, height: 112, borderRadius: 56 },
  avatarBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    alignSelf: "stretch",
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 18,
    fontFamily: fonts.medium,
    fontSize: 18,
    textAlign: "center",
  },
});

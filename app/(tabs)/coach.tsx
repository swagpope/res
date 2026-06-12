import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { FlashList, FlashListRef } from "@shopify/flash-list";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Header } from "@/components/Header";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { CoachMessage, useCoachStore } from "@/stores/coach";
import { haptic } from "@/lib/haptics";

const QUICK_ACTIONS = [
  "How am I doing?",
  "What should I eat?",
  "Plan this week",
  "I'm feeling tired",
];

export default function Coach() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { messages, isTyping, send, markRead } = useCoachStore();
  const [input, setInput] = useState("");
  const listRef = useRef<FlashListRef<CoachMessage>>(null);

  useFocusEffect(
    useCallback(() => {
      markRead();
    }, [markRead]),
  );

  useEffect(() => {
    // keep the latest message in view
    const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages.length, isTyping]);

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    haptic.tap();
    setInput("");
    send(trimmed);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <Header />

      <FlashList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <Bubble message={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 }}
        ListEmptyComponent={<EmptyCoach />}
        ListFooterComponent={isTyping ? <TypingIndicator /> : null}
      />

      {/* Quick action chips above keyboard */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.quickRow}
        keyboardShouldPersistTaps="handled"
      >
        {QUICK_ACTIONS.map((q) => (
          <Pressable
            key={q}
            accessibilityRole="button"
            accessibilityLabel={q}
            onPress={() => submit(q)}
            style={[styles.quickChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.primary, fontFamily: fonts.medium, fontSize: 13 }}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Composer */}
      <View
        style={[
          styles.composer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            marginBottom: insets.bottom + 92,
          },
        ]}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Message your coach..."
          placeholderTextColor={colors.textSecondary}
          multiline
          accessibilityLabel="Message your coach"
          style={[styles.input, { color: colors.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          disabled={!input.trim() || isTyping}
          onPress={() => submit(input)}
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() && !isTyping ? colors.primary : colors.elevated },
          ]}
        >
          <Ionicons
            name="arrow-up"
            size={20}
            color={input.trim() && !isTyping ? "#FFF" : colors.textSecondary}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ message }: { message: CoachMessage }) {
  const { colors } = useTheme();
  const router = useRouter();
  const isUser = message.role === "user";

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(20)}
      style={[styles.bubbleRow, isUser ? styles.bubbleRowUser : styles.bubbleRowCoach]}
    >
      {!isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>F</Text>
        </View>
      )}
      <View style={{ maxWidth: "78%", gap: 6 }}>
        <View
          style={[
            styles.bubble,
            isUser
              ? { backgroundColor: colors.primary, borderBottomRightRadius: 6 }
              : { backgroundColor: colors.elevated, borderBottomLeftRadius: 6 },
          ]}
        >
          <Text
            style={{
              color: isUser ? "#FFFFFF" : colors.text,
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 21,
            }}
          >
            {message.content}
          </Text>
        </View>
        {message.card && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={message.card.label}
            onPress={() => {
              haptic.tap();
              router.push(message.card!.route as never);
            }}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}
          >
            <Ionicons name="open-outline" size={15} color={colors.primary} />
            <Text style={{ color: colors.primary, fontFamily: fonts.medium, fontSize: 13 }}>
              {message.card.label}
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

function Dot({ delay }: { delay: number }) {
  const { colors } = useTheme();
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 280, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 280, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
      ),
    );
  }, [delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: colors.textSecondary }, style]} />;
}

function TypingIndicator() {
  const { colors } = useTheme();
  return (
    <View style={[styles.bubbleRow, styles.bubbleRowCoach]}>
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <Text style={styles.avatarText}>F</Text>
      </View>
      <View style={[styles.bubble, styles.typing, { backgroundColor: colors.elevated }]}>
        <Dot delay={0} />
        <Dot delay={140} />
        <Dot delay={280} />
      </View>
    </View>
  );
}

function EmptyCoach() {
  const { colors } = useTheme();
  return (
    <View style={styles.emptyWrap}>
      <Text style={{ fontSize: 42 }}>🤖</Text>
      <Text style={{ color: colors.text, fontFamily: fonts.heading, fontSize: 18 }}>
        Your coach knows everything you log
      </Text>
      <Text
        style={{
          color: colors.textSecondary,
          fontFamily: fonts.body,
          fontSize: 14,
          textAlign: "center",
          lineHeight: 20,
        }}
      >
        Workouts, meals, PRs, streaks — ask anything, or tap a quick action below.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bubbleRow: { flexDirection: "row", marginVertical: 5, gap: 8 },
  bubbleRowUser: { justifyContent: "flex-end" },
  bubbleRowCoach: { justifyContent: "flex-start" },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
  },
  avatarText: { color: "#FFF", fontFamily: fonts.heading, fontSize: 14 },
  bubble: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  typing: { flexDirection: "row", gap: 5, paddingVertical: 14 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  quickRow: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  quickChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    marginHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, maxHeight: 110, paddingVertical: 8 },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  emptyWrap: { alignItems: "center", gap: 10, paddingTop: 60, paddingHorizontal: 32 },
});

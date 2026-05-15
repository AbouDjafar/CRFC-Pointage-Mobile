import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    if (!identifier.trim() || !password.trim()) {
      setError("Veuillez renseigner votre identifiant et votre mot de passe.");
      return;
    }

    setLoading(true);
    await Haptics.selectionAsync();
    const success = await login(identifier.trim(), password.trim());
    setLoading(false);

    if (success) {
      router.replace("/(tabs)");
      return;
    }

    setError("Identifiant ou mot de passe incorrect.");
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Image
        source={require("@/assets/images/bg_pattern.png")}
        style={styles.pattern}
        contentFit="cover"
      />
      <View style={[styles.overlay, { backgroundColor: "rgba(141,188,66,0.18)" }]} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: insets.top + 18,
              paddingBottom: insets.bottom + 20,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.hero,
              {
                backgroundColor: colors.secondary,
                borderColor: "rgba(255,255,255,0.18)",
              },
            ]}
          >
            <Image
              source={require("@/assets/images/bg_pattern.png")}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <View
              style={[
                styles.heroShade,
                { backgroundColor: "rgba(110,49,140,0.76)" },
              ]}
            />
            <View
              style={[
                styles.heroLogoWrap,
                { backgroundColor: "rgba(255,255,255,0.12)" },
              ]}
            >
              <Image
                source={require("@/assets/images/logo-crfc.jpg")}
                style={styles.heroLogo}
                contentFit="contain"
              />
            </View>
            <Text
              style={[
                styles.heroTitle,
                { color: "#FFFFFF", fontFamily: "Inter_700Bold" },
              ]}
            >
              CRFC Pointage
            </Text>
            <Text
              style={[
                styles.heroSubtitle,
                { color: "rgba(255,255,255,0.82)", fontFamily: "Inter_400Regular" },
              ]}
            >
              Gestion mobile des retards, absences et rapports journaliers
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                shadowColor: colors.secondary,
              },
            ]}
          >
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.kicker,
                  { color: colors.secondary, fontFamily: "Inter_600SemiBold" },
                ]}
              >
                Acces securise
              </Text>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: "Inter_700Bold" },
                ]}
              >
                Connexion
              </Text>
              <Text
                style={[
                  styles.cardText,
                  { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
                ]}
              >
                Connectez-vous avec votre email CRFC ou votre login interne.
              </Text>
            </View>

            <View style={styles.field}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
                ]}
              >
                Email ou login
              </Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.muted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Feather name="user" size={18} color={colors.secondary} />
                <TextInput
                  style={[
                    styles.input,
                    { color: colors.text, fontFamily: "Inter_400Regular" },
                  ]}
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="nom@crfc.local ou nom"
                  placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
                ]}
              >
                Mot de passe
              </Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    backgroundColor: colors.muted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Feather name="lock" size={18} color={colors.secondary} />
                <TextInput
                  style={[
                    styles.input,
                    { color: colors.text, fontFamily: "Inter_400Regular" },
                  ]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Votre mot de passe"
                  placeholderTextColor={colors.mutedForeground}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <Pressable onPress={() => setShowPassword((value) => !value)} hitSlop={8}>
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={18}
                    color={colors.mutedForeground}
                  />
                </Pressable>
              </View>
            </View>

            {!!error && (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: `${colors.destructive}16`,
                    borderColor: `${colors.destructive}35`,
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color={colors.destructive} />
                <Text
                  style={[
                    styles.errorText,
                    { color: colors.destructive, fontFamily: "Inter_500Medium" },
                  ]}
                >
                  {error}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.primaryButton,
                {
                  backgroundColor: colors.primary,
                  opacity: loading ? 0.7 : 1,
                },
              ]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Feather name="log-in" size={18} color="#FFFFFF" />
                  <Text
                    style={[
                      styles.primaryButtonText,
                      { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" },
                    ]}
                  >
                    Se connecter
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1 },
  pattern: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.22,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    gap: 18,
  },
  hero: {
    overflow: "hidden",
    borderRadius: 26,
    paddingHorizontal: 22,
    paddingVertical: 26,
    borderWidth: 1,
    minHeight: 220,
    justifyContent: "center",
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
  },
  heroLogoWrap: {
    width: 80,
    height: 80,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    overflow: "hidden",
  },
  heroLogo: {
    width: 68,
    height: 68,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 32,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    maxWidth: 320,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 24,
    elevation: 5,
    gap: 16,
  },
  cardHeader: {
    gap: 6,
  },
  kicker: {
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  cardTitle: {
    fontSize: 24,
    lineHeight: 28,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 20,
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
  },
  inputShell: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 15,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  primaryButton: {
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryButtonText: {
    fontSize: 16,
  },
});

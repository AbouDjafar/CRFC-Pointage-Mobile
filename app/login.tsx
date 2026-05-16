import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useColors } from '@/hooks/useColors';

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const router = useRouter();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleLogin = async () => {
    setError('');
    if (!loginId.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    setLoading(true);
    await Haptics.selectionAsync();
    const success = await login(loginId.trim(), password.trim());
    setLoading(false);
    if (success) {
      router.replace('/(tabs)');
    } else {
      setError('Identifiant ou mot de passe incorrect, ou compte désactivé.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.primary }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: topPad + 20, paddingBottom: bottomPad + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoSection}>
            <View style={styles.headerImageContainer}>
              <Image source={require('@/assets/images/bg_pattern.png')} style={StyleSheet.absoluteFill} contentFit="cover" />
              <View style={[styles.headerOverlay, { backgroundColor: 'rgba(27,58,107,0.72)' }]} />
              <View style={styles.logoContent}>
                <View style={[styles.logoCircle, { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 1 }]}>
                  <Image source={require('@/assets/images/logo_crfc_pointage.png')} style={styles.logoImage} contentFit="contain" />
                </View>
                <Text style={[styles.appName, { color: '#FFFFFF', fontFamily: 'Inter_700Bold' }]}>CRFC Pointage</Text>
                <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_400Regular' }]}>
                  Système de pointage quotidien
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.cardTitle, { color: colors.text, fontFamily: 'Inter_700Bold' }]}>Connexion</Text>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
                Identifiant (email ou login)
              </Text>
              <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="user" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={loginId} onChangeText={setLoginId}
                  placeholder="Votre identifiant"
                  placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="none" autoCorrect={false} returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>Mot de passe</Text>
              <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="lock" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={password} onChangeText={setPassword}
                  placeholder="••••••••" placeholderTextColor={colors.mutedForeground}
                  secureTextEntry={!showPassword} returnKeyType="done" onSubmitEditing={handleLogin}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                  <Feather name={showPassword ? 'eye-off' : 'eye'} size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
            </View>

            {!!error && (
              <View style={[styles.errorBanner, { backgroundColor: colors.destructive + '15', borderColor: colors.destructive + '30' }]}>
                <Feather name="alert-circle" size={14} color={colors.destructive} />
                <Text style={[styles.errorText, { color: colors.destructive, fontFamily: 'Inter_500Medium' }]}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.loginBtn, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
              onPress={handleLogin} disabled={loading} activeOpacity={0.85}
            >
              {loading ? <ActivityIndicator color="#fff" size="small" /> : (
                <Text style={[styles.loginBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Se connecter</Text>
              )}
            </TouchableOpacity>

            <View style={[styles.divider, { borderTopColor: colors.border }]} />

            <TouchableOpacity style={[styles.registerBtn, { borderColor: colors.brand }]} onPress={() => router.push('/register' as any)} activeOpacity={0.8}>
              <Feather name="user-plus" size={15} color={colors.brand} />
              <Text style={[styles.registerBtnText, { color: colors.brand, fontFamily: 'Inter_600SemiBold' }]}>Créer un compte</Text>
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
  scroll: { flexGrow: 1, paddingHorizontal: 20, justifyContent: 'center', gap: 20 },
  logoSection: {},
  headerImageContainer: { height: 200, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  headerOverlay: { ...StyleSheet.absoluteFillObject },
  logoContent: { alignItems: 'center', gap: 10 },
  logoCircle: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  logoImage: { width: 40, height: 40 },
  appName: { fontSize: 26, letterSpacing: 0.5 },
  subtitle: { fontSize: 13 },
  card: { borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 8 },
  cardTitle: { fontSize: 20, marginBottom: 20 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, marginBottom: 6 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, height: 48, gap: 8 },
  input: { flex: 1, fontSize: 15, height: '100%' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 16 },
  errorText: { fontSize: 13, flex: 1 },
  loginBtn: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4, marginBottom: 16 },
  loginBtnText: { fontSize: 16 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginBottom: 16 },
  registerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 12, height: 46, marginBottom: 14 },
  registerBtnText: { fontSize: 15 },
});

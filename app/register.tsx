import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useColors } from '@/hooks/useColors';

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleRegister = async () => {
    setError('');
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !jobTitle.trim() || !password || !confirmPassword) {
      setError('Tous les champs sont obligatoires.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    await Haptics.selectionAsync();
    const result = await register({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), jobTitle: jobTitle.trim(), password });
    setLoading(false);
    if (result.success) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSuccess(true);
    } else {
      setError(result.error ?? 'Erreur lors de la création du compte.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  if (success) {
    return (
      <View style={[styles.root, { backgroundColor: colors.primary }]}>
        <View style={[styles.successContainer, { paddingTop: topPad + 60 }]}>
          <View style={[styles.successIcon, { backgroundColor: colors.brand + '20', borderColor: colors.brand + '40', borderWidth: 2 }]}>
            <Feather name="check-circle" size={48} color={colors.brand} />
          </View>
          <Text style={[styles.successTitle, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>Compte créé !</Text>
          <Text style={[styles.successText, { color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_400Regular' }]}>
            Votre compte Agent a été créé avec succès. Vous pouvez maintenant vous connecter avec votre email ou le login dérivé ({email.split('@')[0]}).
          </Text>
          <TouchableOpacity style={[styles.goLoginBtn, { backgroundColor: '#fff' }]} onPress={() => router.replace('/login')} activeOpacity={0.85}>
            <Text style={[styles.goLoginBtnText, { color: colors.primary, fontFamily: 'Inter_600SemiBold' }]}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.primary }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: topPad + 16, paddingBottom: bottomPad + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerImageContainer}>
            <Image source={require('@/assets/images/bg_pattern.png')} style={StyleSheet.absoluteFill} contentFit="cover" />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(27,58,107,0.72)' }]} />
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Feather name="arrow-left" size={20} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerContent}>
              <Text style={[styles.headerTitle, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>Nouveau compte</Text>
              <Text style={[styles.headerSub, { color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_400Regular' }]}>Créer un compte Agent CRFC</Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.nameRow}>
              <Field label="Prénom" colors={colors} flex>
                <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                  <TextInput
                    style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                    value={firstName} onChangeText={setFirstName}
                    placeholder="Prénom" placeholderTextColor={colors.mutedForeground}
                  />
                </View>
              </Field>
              <Field label="Nom" colors={colors} flex>
                <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                  <TextInput
                    style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                    value={lastName} onChangeText={setLastName}
                    placeholder="NOM" placeholderTextColor={colors.mutedForeground}
                  />
                </View>
              </Field>
            </View>

            <Field label="Email" colors={colors}>
              <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="at-sign" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={email} onChangeText={setEmail}
                  placeholder="prenom.nom@crfc.cm" placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
                />
              </View>
              <Text style={[styles.hint, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
                La partie avant @ servira aussi de login court
              </Text>
            </Field>

            <Field label="Fonction" colors={colors}>
              <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="briefcase" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={jobTitle} onChangeText={setJobTitle}
                  placeholder="ex: Chargé de programme" placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </Field>

            <Field label="Mot de passe" colors={colors}>
              <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="lock" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={password} onChangeText={setPassword}
                  placeholder="Minimum 6 caractères" placeholderTextColor={colors.mutedForeground}
                  secureTextEntry
                />
              </View>
            </Field>

            <Field label="Confirmer le mot de passe" colors={colors}>
              <View style={[styles.inputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="lock" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={confirmPassword} onChangeText={setConfirmPassword}
                  placeholder="Répéter le mot de passe" placeholderTextColor={colors.mutedForeground}
                  secureTextEntry returnKeyType="done" onSubmitEditing={handleRegister}
                />
              </View>
            </Field>

            {!!error && (
              <View style={[styles.errorBanner, { backgroundColor: colors.destructive + '15', borderColor: colors.destructive + '30' }]}>
                <Feather name="alert-circle" size={14} color={colors.destructive} />
                <Text style={[styles.errorText, { color: colors.destructive, fontFamily: 'Inter_500Medium' }]}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: colors.brand, opacity: loading ? 0.7 : 1 }]}
              onPress={handleRegister} disabled={loading} activeOpacity={0.85}
            >
              {loading ? <ActivityIndicator color="#fff" size="small" /> : (
                <>
                  <Feather name="user-plus" size={16} color="#fff" />
                  <Text style={[styles.submitBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Créer le compte</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
              <Text style={[styles.backLinkText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
                Déjà un compte ? Se connecter
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({ label, children, colors, flex }: { label: string; children: React.ReactNode; colors: any; flex?: boolean }) {
  return (
    <View style={[{ marginBottom: 16 }, flex && { flex: 1 }]}>
      <Text style={[fStyles.label, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>{label}</Text>
      {children}
    </View>
  );
}
const fStyles = StyleSheet.create({ label: { fontSize: 13, marginBottom: 6 } });

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, gap: 20 },
  headerImageContainer: { height: 160, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', padding: 20 },
  backBtn: { position: 'absolute', top: 14, left: 14, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerContent: {},
  headerTitle: { fontSize: 22 },
  headerSub: { fontSize: 13, marginTop: 2 },
  card: { borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 8 },
  nameRow: { flexDirection: 'row', gap: 10 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, height: 48, gap: 8 },
  input: { flex: 1, fontSize: 15, height: '100%' },
  hint: { fontSize: 11, marginTop: 4, marginLeft: 2 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 16 },
  errorText: { fontSize: 13, flex: 1 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 12, marginBottom: 14 },
  submitBtnText: { fontSize: 16 },
  backLink: { alignItems: 'center', paddingVertical: 6 },
  backLinkText: { fontSize: 14 },
  successContainer: { flex: 1, alignItems: 'center', paddingHorizontal: 40, gap: 16 },
  successIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 26 },
  successText: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  goLoginBtn: { borderRadius: 14, paddingHorizontal: 32, paddingVertical: 14, marginTop: 8 },
  goLoginBtnText: { fontSize: 16 },
});

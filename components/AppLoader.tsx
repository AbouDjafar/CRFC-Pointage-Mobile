import { Image } from 'expo-image';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

export function AppLoader({ message = 'Chargement...' }: { message?: string }) {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.logoWrap, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Image
          source={require('@/assets/images/logo_crfc_pointage.png')}
          style={styles.logo}
          contentFit="contain"
        />
      </View>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.message, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  logoWrap: {
    width: 104,
    height: 104,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  logo: {
    width: 72,
    height: 72,
  },
  message: {
    fontSize: 14,
  },
});

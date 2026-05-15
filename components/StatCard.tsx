import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface StatCardProps {
  label: string;
  value: number | string;
  color?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, color, icon }: StatCardProps) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {icon && <View style={styles.iconRow}>{icon}</View>}
      <Text style={[styles.value, { color: color ?? colors.primary, fontFamily: 'Inter_700Bold' }]}>
        {value}
      </Text>
      <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 70,
  },
  iconRow: {
    marginBottom: 6,
  },
  value: {
    fontSize: 26,
    lineHeight: 30,
  },
  label: {
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
});

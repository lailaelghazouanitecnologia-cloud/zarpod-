import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { colors, spacing, fontSize } from '../utils/theme';
import { sendCommand } from '../services/api';

export default function PowerScreen({ route }) {
  const { agentId, agentName } = route.params;
  const [loading, setLoading] = useState(false);

  const handlePower = (action) => {
    const actionText = action === 'shutdown' ? 'APAGAR' : 'REINICIAR';

    Alert.alert(
      `${actionText} equipo`,
      `Estas seguro de que quieres ${actionText.toLowerCase()} "${agentName || agentId}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: actionText,
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const res = await sendCommand(agentId, 'power', { action });
              const result = res.result?.payload || {};
              Alert.alert(
                result.success ? 'Exito' : 'Error',
                result.message || 'Comando enviado'
              );
            } catch (e) {
              Alert.alert('Error', e.message);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Control de Energia</Text>
        <Text style={styles.subtitle}>{agentName || agentId}</Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.button, styles.rebootBtn]}
              onPress={() => handlePower('reboot')}
            >
              <Text style={styles.btnIcon}>🔄</Text>
              <Text style={styles.btnText}>Reiniciar</Text>
              <Text style={styles.btnDesc}>Reinicia el sistema de forma segura</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.shutdownBtn]}
              onPress={() => handlePower('shutdown')}
            >
              <Text style={styles.btnIcon}>⏻</Text>
              <Text style={styles.btnText}>Apagar</Text>
              <Text style={styles.btnDesc}>Apaga el sistema completamente</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: 'bold',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  buttons: {
    width: '100%',
    gap: spacing.md,
  },
  button: {
    borderRadius: 12,
    padding: spacing.lg,
    alignItems: 'center',
  },
  rebootBtn: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  shutdownBtn: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  btnIcon: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  btnText: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
  btnDesc: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
});

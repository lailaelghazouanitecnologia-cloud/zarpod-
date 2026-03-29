import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, fontSize } from '../utils/theme';

export default function AgentCard({ agent, onPress }) {
  const isOnline = agent.is_online || agent.status === 'online';
  const stats = agent.latest_stats;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={styles.nameRow}>
          <View style={[styles.dot, { backgroundColor: isOnline ? colors.online : colors.offline }]} />
          <Text style={styles.name} numberOfLines={1}>
            {agent.name || agent.id}
          </Text>
        </View>
        {agent.is_self ? (
          <View style={styles.selfBadge}>
            <Text style={styles.selfText}>RPi</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.info}>{agent.os_info || 'Sin info'}</Text>
      <Text style={styles.ip}>{agent.ip_address || ''}</Text>

      {isOnline && stats ? (
        <View style={styles.statsRow}>
          <View style={styles.miniStat}>
            <Text style={styles.miniLabel}>CPU</Text>
            <Text style={styles.miniValue}>{stats.cpu_percent?.toFixed(0)}%</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={styles.miniLabel}>RAM</Text>
            <Text style={styles.miniValue}>{stats.ram_percent?.toFixed(0)}%</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={styles.miniLabel}>Disco</Text>
            <Text style={styles.miniValue}>{stats.disk_percent?.toFixed(0)}%</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.offlineText}>{isOnline ? 'Cargando...' : 'Desconectado'}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  name: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '600',
    flex: 1,
  },
  selfBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
  },
  selfText: {
    color: colors.text,
    fontSize: fontSize.xs,
    fontWeight: 'bold',
  },
  info: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginBottom: 2,
  },
  ip: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginBottom: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    padding: spacing.sm,
  },
  miniStat: {
    alignItems: 'center',
  },
  miniLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  miniValue: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: 'bold',
  },
  offlineText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
});

import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, fontSize } from '../utils/theme';
import { getAgent } from '../services/api';
import StatCard from '../components/StatCard';

export default function AgentDetailScreen({ route, navigation }) {
  const { agentId } = route.params;
  const [agent, setAgent] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAgent = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const data = await getAgent(agentId);
      setAgent(data);
      navigation.setOptions({ title: data.name || agentId });
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAgent();
      const interval = setInterval(() => fetchAgent(), 5000);
      return () => clearInterval(interval);
    }, [agentId])
  );

  if (!agent) return null;

  const stats = agent.latest_stats || {};
  const isOnline = agent.is_online || agent.status === 'online';

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchAgent(true)} tintColor={colors.primary} />}
    >
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={[styles.dot, { backgroundColor: isOnline ? colors.online : colors.offline }]} />
          <Text style={styles.name}>{agent.name}</Text>
        </View>
        <Text style={styles.infoText}>{agent.os_info}</Text>
        <Text style={styles.infoText}>IP: {agent.ip_address}</Text>
        <Text style={styles.infoMuted}>Ultima conexion: {agent.last_seen ? new Date(agent.last_seen).toLocaleString() : 'N/A'}</Text>
      </View>

      {isOnline && stats.cpu_percent !== undefined ? (
        <>
          <Text style={styles.sectionTitle}>Sistema</Text>
          <View style={styles.statsGrid}>
            <StatCard label="CPU" value={stats.cpu_percent} unit="%" icon="🖥" color={colors.primary} />
            <StatCard label="RAM" value={stats.ram_percent} unit="%" icon="💾" color={colors.accent} />
            <StatCard label="Disco" value={stats.disk_percent} unit="%" icon="📀" color={colors.warning} />
            <StatCard
              label="Red Enviado"
              value={stats.net_sent_mb || 0}
              unit=" MB"
              icon="📤"
              color={colors.success}
            />
          </View>

          <View style={styles.detailsCard}>
            <DetailRow label="RAM Total" value={`${stats.ram_total_gb?.toFixed(1) || 0} GB`} />
            <DetailRow label="RAM Usada" value={`${stats.ram_used_gb?.toFixed(1) || 0} GB`} />
            <DetailRow label="Disco Total" value={`${stats.disk_total_gb?.toFixed(1) || 0} GB`} />
            <DetailRow label="Disco Usado" value={`${stats.disk_used_gb?.toFixed(1) || 0} GB`} />
            <DetailRow label="Red Recibido" value={`${stats.net_recv_mb?.toFixed(1) || 0} MB`} />
          </View>
        </>
      ) : (
        <View style={styles.offlineCard}>
          <Text style={styles.offlineText}>
            {isOnline ? 'Cargando estadisticas...' : 'Agente desconectado'}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
  },
  name: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: 'bold',
  },
  infoText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  infoMuted: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  detailValue: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  offlineCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.xl,
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  offlineText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
});

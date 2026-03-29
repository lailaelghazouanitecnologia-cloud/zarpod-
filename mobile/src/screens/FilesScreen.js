import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Modal, ScrollView,
} from 'react-native';
import { colors, spacing, fontSize } from '../utils/theme';
import { sendCommand } from '../services/api';

export default function FilesScreen({ route }) {
  const { agentId } = route.params;
  const [path, setPath] = useState('/');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fileContent, setFileContent] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);

  const fetchDir = async (dirPath) => {
    setLoading(true);
    try {
      const res = await sendCommand(agentId, 'file_list', { path: dirPath });
      const result = res.result?.payload || {};
      if (result.success) {
        setItems(result.items || []);
        setPath(result.path || dirPath);
      } else {
        Alert.alert('Error', result.message || 'No se pudo listar');
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDir(path);
  }, []);

  const openFile = async (item) => {
    if (item.is_dir) {
      fetchDir(item.path);
      return;
    }

    if (item.size > 1024 * 1024) {
      Alert.alert('Error', 'Archivo demasiado grande para ver');
      return;
    }

    try {
      const res = await sendCommand(agentId, 'file_read', { path: item.path });
      const result = res.result?.payload || {};
      if (result.success) {
        setFileContent(result.content);
        setViewingFile(item.name);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const goUp = () => {
    const parent = path.split('/').slice(0, -1).join('/') || '/';
    fetchDir(parent);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.pathBar}>
        <TouchableOpacity onPress={goUp} style={styles.upBtn}>
          <Text style={styles.upText}>⬆</Text>
        </TouchableOpacity>
        <Text style={styles.pathText} numberOfLines={1}>{path}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.path}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.fileRow} onPress={() => openFile(item)}>
              <Text style={styles.fileIcon}>{item.is_dir ? '📁' : '📄'}</Text>
              <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.fileMeta}>
                  {item.is_dir ? 'Carpeta' : formatSize(item.size)}
                  {item.permissions ? ` • ${item.permissions}` : ''}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Directorio vacio</Text>
          }
        />
      )}

      <Modal visible={!!viewingFile} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>{viewingFile}</Text>
              <TouchableOpacity onPress={() => { setViewingFile(null); setFileContent(null); }}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.codeText}>{fileContent}</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pathBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  upBtn: {
    padding: spacing.sm,
    marginRight: spacing.sm,
  },
  upText: {
    fontSize: 18,
  },
  pathText: {
    color: colors.accent,
    fontSize: fontSize.sm,
    flex: 1,
    fontFamily: 'monospace',
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  fileIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  fileMeta: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  empty: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 40,
    fontSize: fontSize.md,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    height: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: '600',
    flex: 1,
  },
  closeBtn: {
    color: colors.danger,
    fontSize: 20,
    padding: spacing.sm,
  },
  modalContent: {
    padding: spacing.md,
  },
  codeText: {
    color: '#ccc',
    fontSize: fontSize.sm,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
});

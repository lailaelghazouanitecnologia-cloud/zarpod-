import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import { colors, spacing, fontSize } from '../utils/theme';
import { sendCommand } from '../services/api';

export default function TerminalScreen({ route }) {
  const { agentId, agentName } = route.params;
  const [command, setCommand] = useState('');
  const [output, setOutput] = useState([]);
  const [running, setRunning] = useState(false);
  const scrollRef = useRef(null);

  const executeCommand = async () => {
    if (!command.trim() || running) return;

    const cmd = command.trim();
    setCommand('');
    setOutput(prev => [...prev, { type: 'cmd', text: `$ ${cmd}` }]);
    setRunning(true);

    try {
      const res = await sendCommand(agentId, 'shell', { cmd, timeout: 30 });
      const result = res.result?.payload || res.result || {};

      if (result.stdout) {
        setOutput(prev => [...prev, { type: 'out', text: result.stdout }]);
      }
      if (result.stderr) {
        setOutput(prev => [...prev, { type: 'err', text: result.stderr }]);
      }
      if (result.exit_code !== undefined && result.exit_code !== 0) {
        setOutput(prev => [...prev, { type: 'err', text: `Exit code: ${result.exit_code}` }]);
      }
    } catch (e) {
      setOutput(prev => [...prev, { type: 'err', text: `Error: ${e.message}` }]);
    } finally {
      setRunning(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>{agentName || agentId}</Text>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.output}
        contentContainerStyle={styles.outputContent}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        <Text style={styles.welcome}>Conectado a {agentName || agentId}</Text>
        {output.map((line, i) => (
          <Text
            key={i}
            style={[
              styles.line,
              line.type === 'cmd' && styles.lineCmd,
              line.type === 'err' && styles.lineErr,
            ]}
          >
            {line.text}
          </Text>
        ))}
        {running && <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 8 }} />}
      </ScrollView>

      <View style={styles.inputRow}>
        <Text style={styles.prompt}>$</Text>
        <TextInput
          style={styles.input}
          value={command}
          onChangeText={setCommand}
          placeholder="Escribe un comando..."
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={executeCommand}
          editable={!running}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={executeCommand} disabled={running}>
          <Text style={styles.sendText}>{'>'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    backgroundColor: colors.surface,
    padding: spacing.sm,
    paddingTop: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: {
    color: colors.accent,
    fontSize: fontSize.sm,
    fontFamily: Platform?.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  output: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  outputContent: {
    paddingVertical: spacing.md,
  },
  welcome: {
    color: colors.success,
    fontSize: fontSize.sm,
    fontFamily: Platform?.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: spacing.md,
  },
  line: {
    color: '#ccc',
    fontSize: fontSize.sm,
    fontFamily: Platform?.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 2,
  },
  lineCmd: {
    color: colors.accent,
    fontWeight: 'bold',
  },
  lineErr: {
    color: colors.danger,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  prompt: {
    color: colors.accent,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    marginRight: spacing.sm,
    fontFamily: Platform?.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  input: {
    flex: 1,
    backgroundColor: '#000',
    color: colors.text,
    borderRadius: 8,
    padding: spacing.sm,
    fontSize: fontSize.md,
    fontFamily: Platform?.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  sendBtn: {
    backgroundColor: colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  sendText: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
});

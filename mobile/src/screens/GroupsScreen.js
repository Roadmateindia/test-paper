import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Modal, ActivityIndicator, Alert, Clipboard,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import { getGroups, createGroup, joinGroup } from '../utils/api';

export default function GroupsScreen({ navigation }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const { data } = await getGroups();
      setGroups(data.groups);
    } catch {
      Alert.alert('Error', 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!name.trim()) return Alert.alert('Required', 'Group name is required');
    setSubmitting(true);
    try {
      await createGroup(name.trim(), desc.trim());
      setShowCreate(false); setName(''); setDesc('');
      load();
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to create group');
    } finally { setSubmitting(false); }
  };

  const handleJoin = async () => {
    if (!code.trim()) return Alert.alert('Required', 'Enter invite code');
    setSubmitting(true);
    try {
      await joinGroup(code.trim().toUpperCase());
      setShowJoin(false); setCode('');
      load();
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Invalid invite code');
    } finally { setSubmitting(false); }
  };

  const renderGroup = ({ item }) => (
    <TouchableOpacity
      style={s.card}
      onPress={() => navigation.navigate('GroupDetail', { groupId: item.id, groupName: item.name })}
    >
      <View style={s.cardIcon}>
        <Text style={s.iconText}>{item.name?.[0]?.toUpperCase()}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.groupName}>{item.name}</Text>
        <Text style={s.groupMeta}>{item.member_count} members · {item.role === 'admin' ? '★ Admin' : 'Member'}</Text>
        {item.description ? <Text style={s.groupDesc} numberOfLines={1}>{item.description}</Text> : null}
      </View>
      {item.pending_papers > 0 && (
        <View style={s.pendingBadge}>
          <Text style={s.pendingText}>{item.pending_papers}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Study Groups</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={s.btnGhost} onPress={() => setShowJoin(true)}>
            <Text style={s.btnGhostText}>Join</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnPrimary} onPress={() => setShowCreate(true)}>
            <Text style={s.btnPrimaryText}>+ Create</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : groups.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>👥</Text>
          <Text style={s.emptyTitle}>No groups yet</Text>
          <Text style={s.emptyDesc}>Create a group and invite your study partners to collaborate</Text>
          <TouchableOpacity style={[s.btnPrimary, { marginTop: 20 }]} onPress={() => setShowCreate(true)}>
            <Text style={s.btnPrimaryText}>Create First Group</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={groups}
          renderItem={renderGroup}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: spacing.md, gap: 10 }}
        />
      )}

      {/* Create Modal */}
      <Modal visible={showCreate} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.overlay}>
            <View style={s.modal}>
              <Text style={s.modalTitle}>Create Study Group</Text>
              <Text style={s.fieldLabel}>Group Name *</Text>
              <TextInput style={s.input} placeholder="e.g. RAS 2025 Batch" placeholderTextColor={colors.textMuted} value={name} onChangeText={setName} />
              <Text style={s.fieldLabel}>Description</Text>
              <TextInput style={s.input} placeholder="Optional description" placeholderTextColor={colors.textMuted} value={desc} onChangeText={setDesc} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <TouchableOpacity style={[s.btnGhost, { flex: 1 }]} onPress={() => setShowCreate(false)}><Text style={s.btnGhostText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[s.btnPrimary, { flex: 1 }]} onPress={handleCreate} disabled={submitting}>
                  <Text style={s.btnPrimaryText}>{submitting ? '...' : 'Create'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Join Modal */}
      <Modal visible={showJoin} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.overlay}>
            <View style={s.modal}>
              <Text style={s.modalTitle}>Join a Group</Text>
              <Text style={s.fieldLabel}>Invite Code</Text>
              <TextInput style={s.input} placeholder="e.g. AB12CD34" placeholderTextColor={colors.textMuted} value={code} onChangeText={(t) => setCode(t.toUpperCase())} autoCapitalize="characters" />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <TouchableOpacity style={[s.btnGhost, { flex: 1 }]} onPress={() => setShowJoin(false)}><Text style={s.btnGhostText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[s.btnPrimary, { flex: 1 }]} onPress={handleJoin} disabled={submitting}>
                  <Text style={s.btnPrimaryText}>{submitting ? '...' : 'Join'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, paddingTop: spacing.sm },
  headerTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.border },
  cardIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 20, fontWeight: '800', color: '#fff' },
  groupName: { fontSize: 16, fontWeight: '700', color: colors.text },
  groupMeta: { fontSize: 12, color: colors.primary, marginTop: 2 },
  groupDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  pendingBadge: { backgroundColor: '#FF4D4F', borderRadius: 20, width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  pendingText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.lg, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 20 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, color: colors.text, fontSize: 15, marginBottom: 12 },
  btnPrimary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center' },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnGhost: { backgroundColor: colors.bgElevated, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  btnGhostText: { color: colors.text, fontWeight: '600', fontSize: 14 },
});

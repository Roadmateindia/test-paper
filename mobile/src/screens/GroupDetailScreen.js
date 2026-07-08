import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert, Clipboard,
  TextInput, KeyboardAvoidingView, Platform, Modal,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import {
  getGroupDetails,
  getGroupMessages, sendGroupMessage,
  getDirectMessages, sendDirectMessage,
  getGroupNotes, createGroupNote,
} from '../utils/api';
import useAuthStore from '../store/authStore';

const TABS = ['Members', 'Feed', 'Leaderboard', 'Chat', 'Notes'];
const POLL_MS = 3000;

export default function GroupDetailScreen({ route, navigation }) {
  const { groupId, groupName } = route.params;
  const { user } = useAuthStore();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Members');
  const [copied, setCopied] = useState(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const chatPollRef = useRef(null);
  const chatLastId = useRef(0);
  const chatListRef = useRef(null);

  // DM state
  const [dmVisible, setDmVisible] = useState(false);
  const [dmTarget, setDmTarget] = useState(null);
  const [dmMessages, setDmMessages] = useState([]);
  const [dmInput, setDmInput] = useState('');
  const [dmSending, setDmSending] = useState(false);
  const dmPollRef = useRef(null);
  const dmLastId = useRef(0);

  // Notes state
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [addNoteVisible, setAddNoteVisible] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [viewNoteVisible, setViewNoteVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);

  useEffect(() => {
    getGroupDetails(groupId)
      .then(({ data }) => setGroup(data.group))
      .catch(() => { Alert.alert('Error', 'Failed to load group'); navigation.goBack(); })
      .finally(() => setLoading(false));
  }, [groupId]);

  // Start/stop chat polling based on active tab
  useEffect(() => {
    if (tab === 'Chat') {
      // Load initial messages
      getGroupMessages(groupId, 0)
        .then(({ data }) => {
          if (data.messages?.length) {
            setChatMessages(data.messages);
            chatLastId.current = data.messages[data.messages.length - 1].id;
          }
        })
        .catch(() => {});

      chatPollRef.current = setInterval(() => {
        getGroupMessages(groupId, chatLastId.current)
          .then(({ data }) => {
            if (data.messages?.length) {
              setChatMessages((prev) => [...prev, ...data.messages]);
              chatLastId.current = data.messages[data.messages.length - 1].id;
            }
          })
          .catch(() => {});
      }, POLL_MS);
    } else {
      clearInterval(chatPollRef.current);
    }

    if (tab === 'Notes') {
      setNotesLoading(true);
      getGroupNotes(groupId)
        .then(({ data }) => setNotes(data.notes || []))
        .catch(() => {})
        .finally(() => setNotesLoading(false));
    }

    return () => clearInterval(chatPollRef.current);
  }, [tab, groupId]);

  // Scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (chatMessages.length && chatListRef.current) {
      setTimeout(() => chatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [chatMessages]);

  const sendChat = async () => {
    if (!chatInput.trim() || chatSending) return;
    setChatSending(true);
    try {
      const { data } = await sendGroupMessage(groupId, chatInput.trim());
      setChatMessages((prev) => [...prev, data.message]);
      chatLastId.current = data.message.id;
      setChatInput('');
    } catch {
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setChatSending(false);
    }
  };

  const openDM = (member) => {
    setDmTarget(member);
    setDmMessages([]);
    dmLastId.current = 0;
    setDmVisible(true);

    getDirectMessages(member.id, 0)
      .then(({ data }) => {
        if (data.messages?.length) {
          setDmMessages(data.messages);
          dmLastId.current = data.messages[data.messages.length - 1].id;
        }
      })
      .catch(() => {});

    dmPollRef.current = setInterval(() => {
      getDirectMessages(member.id, dmLastId.current)
        .then(({ data }) => {
          if (data.messages?.length) {
            setDmMessages((prev) => [...prev, ...data.messages]);
            dmLastId.current = data.messages[data.messages.length - 1].id;
          }
        })
        .catch(() => {});
    }, POLL_MS);
  };

  const closeDM = () => {
    clearInterval(dmPollRef.current);
    setDmVisible(false);
    setDmTarget(null);
    setDmInput('');
  };

  const sendDM = async () => {
    if (!dmInput.trim() || dmSending || !dmTarget) return;
    setDmSending(true);
    try {
      const { data } = await sendDirectMessage(dmTarget.id, dmInput.trim());
      setDmMessages((prev) => [...prev, data.message]);
      dmLastId.current = data.message.id;
      setDmInput('');
    } catch {
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setDmSending(false);
    }
  };

  const saveNote = async () => {
    if (!noteTitle.trim()) { Alert.alert('Error', 'Title is required'); return; }
    setNoteSaving(true);
    try {
      const { data } = await createGroupNote(groupId, { title: noteTitle.trim(), content: noteContent.trim() });
      setNotes((prev) => [data.note, ...prev]);
      setAddNoteVisible(false);
      setNoteTitle('');
      setNoteContent('');
    } catch {
      Alert.alert('Error', 'Failed to save note');
    } finally {
      setNoteSaving(false);
    }
  };

  const copyCode = () => {
    Clipboard.setString(group.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
  if (!group) return null;

  const members = group.members || [];
  const logs = group.recent_logs || [];
  const pendingPapers = group.pending_papers || [];
  const sorted = [...members].sort((a, b) => b.xp - a.xp);

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.groupIcon}><Text style={s.groupIconText}>{group.name?.[0]?.toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.groupName}>{group.name}</Text>
          {group.description ? <Text style={s.groupDesc} numberOfLines={1}>{group.description}</Text> : null}
        </View>
      </View>

      {/* Invite code row */}
      <View style={s.codeRow}>
        <Text style={s.codeLabel}>Invite Code: </Text>
        <Text style={s.code}>{group.invite_code}</Text>
        <TouchableOpacity onPress={copyCode} style={s.copyBtn}>
          <Text style={s.copyBtnText}>{copied ? '✓ Copied' : 'Copy'}</Text>
        </TouchableOpacity>
      </View>

      {/* Action buttons */}
      <View style={s.actionRow}>
        <TouchableOpacity style={[s.actionBtn, { flex: 1 }]} onPress={() => navigation.navigate('StudyLog', { group_id: group.id, group_name: group.name })}>
          <Text style={s.actionBtnText}>📖 Log Study</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.actionBtnGhost, { flex: 1 }]} onPress={() => navigation.navigate('Papers')}>
          <Text style={s.actionBtnGhostText}>📝 Papers</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs — scrollable so all 5 fit */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabScroll} contentContainerStyle={s.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Members tab ── */}
      {tab === 'Members' && (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 8 }}>
          {members.map((m) => (
            <View key={m.id} style={s.memberCard}>
              <View style={s.memberAvatar}><Text style={s.memberAvatarText}>{m.name?.[0]?.toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.memberName}>{m.name}{m.id === user?.id ? <Text style={s.youTag}> you</Text> : ''}</Text>
                <Text style={s.memberRole}>{m.role === 'admin' ? '★ Admin' : 'Member'}</Text>
              </View>
              <View style={s.memberRight}>
                <Text style={s.xpText}>{m.xp} XP</Text>
                <Text style={s.streakText}>{m.streak}🔥</Text>
                {m.id !== user?.id && (
                  <TouchableOpacity style={s.dmBtn} onPress={() => openDM(m)}>
                    <Text style={s.dmBtnText}>💬 DM</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* ── Feed tab ── */}
      {tab === 'Feed' && (
        <ScrollView contentContainerStyle={{ padding: spacing.md }}>
          {pendingPapers.length > 0 && (
            <View style={{ marginBottom: 16 }}>
              <Text style={s.feedSectionLabel}>📝 Papers to Solve</Text>
              {pendingPapers.map((p) => (
                <View key={p.assignment_id} style={s.paperCard}>
                  <Text style={s.paperCardTitle}>{p.title}</Text>
                  <Text style={s.paperCardMeta}>
                    by {p.creator_name} · {p.question_count} questions{p.time_limit_minutes ? ` · ${p.time_limit_minutes} min` : ''}
                  </Text>
                  <TouchableOpacity
                    style={s.paperSolveBtn}
                    onPress={() => navigation.navigate('PaperSolve', { paperId: p.paper_id, assignmentId: p.assignment_id })}
                  >
                    <Text style={s.paperSolveBtnText}>Solve Paper</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: colors.border, marginBottom: 16 }} />
            </View>
          )}
          {group.my_papers?.length > 0 && (
            <View style={{ marginBottom: 16 }}>
              <Text style={s.feedSectionLabel}>📋 Papers I Created</Text>
              {group.my_papers.map((p) => (
                <View key={p.paper_id} style={[s.paperCard, { borderColor: colors.success + '44', backgroundColor: colors.success + '08' }]}>
                  <Text style={s.paperCardTitle}>{p.title}</Text>
                  <Text style={s.paperCardMeta}>
                    {p.question_count} questions{p.time_limit_minutes ? ` · ${p.time_limit_minutes} min` : ''} · {p.completed_count}/{p.total_assigned} solved
                  </Text>
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: colors.border, marginBottom: 16 }} />
            </View>
          )}
          <Text style={[s.feedSectionLabel, { marginBottom: 8 }]}>📖 Study Activity</Text>
          {logs.length === 0 ? (
            <View style={s.empty}><Text style={s.emptyText}>No study logs yet. Be first to log a topic!</Text></View>
          ) : logs.map((log) => (
            <View key={log.id} style={s.logCard}>
              <View style={s.logAvatar}><Text style={s.logAvatarText}>{log.user_name?.[0]?.toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.logUser}>{log.user_name} <Text style={s.logDate}>· {log.study_date}</Text></Text>
                <Text style={s.logTopic}>{log.topic}</Text>
                {log.subject ? <Text style={s.logSubject}>{log.subject}</Text> : null}
              </View>
              {log.time_spent_minutes > 0 && <Text style={s.logTime}>{log.time_spent_minutes}m</Text>}
            </View>
          ))}
        </ScrollView>
      )}

      {/* ── Leaderboard tab ── */}
      {tab === 'Leaderboard' && (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 8 }}>
          {sorted.map((m, i) => (
            <View key={m.id} style={[s.lbRow, m.id === user?.id && s.lbRowYou]}>
              <Text style={[s.lbRank, i === 0 && { color: '#FFD700' }, i === 1 && { color: '#C0C0C0' }, i === 2 && { color: '#CD7F32' }]}>
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
              </Text>
              <View style={s.memberAvatar}><Text style={s.memberAvatarText}>{m.name?.[0]?.toUpperCase()}</Text></View>
              <Text style={[s.memberName, { flex: 1 }]}>{m.name}</Text>
              <Text style={s.xpText}>{m.xp} XP</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {/* ── Chat tab ── */}
      {tab === 'Chat' && (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={120}>
          <ScrollView
            ref={chatListRef}
            contentContainerStyle={{ padding: spacing.md, gap: 8, flexGrow: 1 }}
            onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: false })}
          >
            {chatMessages.length === 0 && (
              <View style={s.empty}><Text style={s.emptyText}>No messages yet. Start the conversation!</Text></View>
            )}
            {chatMessages.map((msg) => {
              const isMe = msg.user_id === user?.id;
              return (
                <View key={msg.id} style={[s.msgRow, isMe && s.msgRowMe]}>
                  {!isMe && <View style={s.msgAvatar}><Text style={s.msgAvatarText}>{msg.user_name?.[0]?.toUpperCase()}</Text></View>}
                  <View style={{ maxWidth: '75%' }}>
                    {!isMe && <Text style={s.msgSender}>{msg.user_name}</Text>}
                    <View style={[s.bubble, isMe ? s.bubbleMe : s.bubbleThem]}>
                      <Text style={[s.bubbleText, isMe && s.bubbleTextMe]}>{msg.message}</Text>
                    </View>
                    <Text style={[s.msgTime, isMe && { textAlign: 'right' }]}>{formatTime(msg.created_at)}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <View style={s.chatInputRow}>
            <TextInput
              style={s.chatInput}
              placeholder="Type a message..."
              placeholderTextColor={colors.textMuted}
              value={chatInput}
              onChangeText={setChatInput}
              multiline
              returnKeyType="send"
              onSubmitEditing={sendChat}
            />
            <TouchableOpacity style={s.sendBtn} onPress={sendChat} disabled={chatSending || !chatInput.trim()}>
              {chatSending
                ? <ActivityIndicator size="small" color="#fff" />
                : <Text style={s.sendBtnText}>Send</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {/* ── Notes tab ── */}
      {tab === 'Notes' && (
        <View style={{ flex: 1 }}>
          <View style={s.notesHeader}>
            <Text style={s.notesTitleText}>Group Notes</Text>
            <TouchableOpacity style={s.addNoteBtn} onPress={() => setAddNoteVisible(true)}>
              <Text style={s.addNoteBtnText}>+ Add Note</Text>
            </TouchableOpacity>
          </View>
          {notesLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          ) : (
            <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 10 }}>
              {notes.length === 0 && (
                <View style={s.empty}><Text style={s.emptyText}>No notes yet. Add the first one!</Text></View>
              )}
              {notes.map((n) => (
                <TouchableOpacity
                  key={n.id}
                  style={s.noteCard}
                  activeOpacity={0.75}
                  onPress={() => { setSelectedNote(n); setViewNoteVisible(true); }}
                >
                  <Text style={s.noteTitle}>{n.title}</Text>
                  {n.content ? <Text style={s.noteContent} numberOfLines={3}>{n.content}</Text> : null}
                  {n.image_data ? (
                    <Image source={{ uri: n.image_data }} style={s.noteImage} resizeMode="cover" />
                  ) : null}
                  <Text style={s.noteAuthor}>{n.user_name} · {new Date(n.created_at).toLocaleDateString()}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {/* ── DM Modal ── */}
      <Modal visible={dmVisible} animationType="slide" onRequestClose={closeDM}>
        <SafeAreaView style={s.safe}>
          <View style={s.dmHeader}>
            <TouchableOpacity onPress={closeDM} style={{ padding: 8 }}>
              <Text style={{ color: colors.primary, fontSize: 16 }}>← Back</Text>
            </TouchableOpacity>
            <Text style={s.dmTitle}>💬 {dmTarget?.name}</Text>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
            <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 8, flexGrow: 1 }}>
              {dmMessages.length === 0 && (
                <View style={s.empty}><Text style={s.emptyText}>No messages yet.</Text></View>
              )}
              {dmMessages.map((msg) => {
                const isMe = msg.from_id === user?.id;
                return (
                  <View key={msg.id} style={[s.msgRow, isMe && s.msgRowMe]}>
                    <View style={{ maxWidth: '75%' }}>
                      <View style={[s.bubble, isMe ? s.bubbleMe : s.bubbleThem]}>
                        <Text style={[s.bubbleText, isMe && s.bubbleTextMe]}>{msg.message}</Text>
                      </View>
                      <Text style={[s.msgTime, isMe && { textAlign: 'right' }]}>{formatTime(msg.created_at)}</Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
            <View style={s.chatInputRow}>
              <TextInput
                style={s.chatInput}
                placeholder="Type a message..."
                placeholderTextColor={colors.textMuted}
                value={dmInput}
                onChangeText={setDmInput}
                multiline
              />
              <TouchableOpacity style={s.sendBtn} onPress={sendDM} disabled={dmSending || !dmInput.trim()}>
                {dmSending
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={s.sendBtnText}>Send</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* ── View Note Modal ── */}
      <Modal visible={viewNoteVisible} animationType="slide" onRequestClose={() => setViewNoteVisible(false)}>
        <SafeAreaView style={s.safe}>
          <View style={s.dmHeader}>
            <TouchableOpacity onPress={() => setViewNoteVisible(false)} style={{ padding: 8 }}>
              <Text style={{ color: colors.primary, fontSize: 16 }}>← Back</Text>
            </TouchableOpacity>
            <Text style={s.dmTitle}>Note</Text>
            <View style={{ width: 60 }} />
          </View>
          <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 12 }}>
            {selectedNote && (
              <>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 20, fontFamily: 'Sora', lineHeight: 28 }}>{selectedNote.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{selectedNote.user_name} · {new Date(selectedNote.created_at).toLocaleDateString()}</Text>
                {selectedNote.content ? (
                  <Text style={{ color: colors.text, fontSize: 16, lineHeight: 26, marginTop: 8 }}>{selectedNote.content}</Text>
                ) : null}
                {selectedNote.image_data ? (
                  <Image source={{ uri: selectedNote.image_data }} style={{ width: '100%', height: 300, borderRadius: 12, marginTop: 12 }} resizeMode="contain" />
                ) : null}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* ── Add Note Modal ── */}
      <Modal visible={addNoteVisible} animationType="slide" onRequestClose={() => setAddNoteVisible(false)}>
        <SafeAreaView style={s.safe}>
          <View style={s.dmHeader}>
            <Text style={s.dmTitle}>Add Note</Text>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={80}>
            <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 12 }} keyboardShouldPersistTaps="handled">
              <TextInput
                style={s.noteInput}
                placeholder="Title *"
                placeholderTextColor={colors.textMuted}
                value={noteTitle}
                onChangeText={setNoteTitle}
                returnKeyType="next"
              />
              <TextInput
                style={[s.noteInput, { minHeight: 120, textAlignVertical: 'top' }]}
                placeholder="Content (optional)"
                placeholderTextColor={colors.textMuted}
                value={noteContent}
                onChangeText={setNoteContent}
                multiline
              />
            </ScrollView>
            <View style={s.noteModalActions}>
              <TouchableOpacity
                style={[s.noteActionBtn, s.noteActionBtnGhost]}
                onPress={() => { setAddNoteVisible(false); setNoteTitle(''); setNoteContent(''); }}
              >
                <Text style={s.noteActionBtnGhostText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.noteActionBtn, { backgroundColor: colors.primary }]}
                onPress={saveNote}
                disabled={noteSaving}
              >
                {noteSaving
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={s.noteActionBtnText}>Save Note</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, paddingBottom: 8 },
  groupIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  groupIconText: { fontSize: 22, fontWeight: '800', color: '#fff' },
  groupName: { fontSize: 20, fontWeight: '800', color: colors.text },
  groupDesc: { fontSize: 12, color: colors.textMuted },
  codeRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: spacing.md, marginBottom: 10, backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: colors.border },
  codeLabel: { fontSize: 12, color: colors.textMuted },
  code: { fontSize: 18, fontWeight: '800', color: colors.primary, letterSpacing: 2, fontFamily: 'monospace', flex: 1 },
  copyBtn: { backgroundColor: colors.bgElevated, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 },
  copyBtnText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10, marginHorizontal: spacing.md, marginBottom: 12 },
  actionBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  actionBtnGhost: { borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard },
  actionBtnGhostText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  tabScroll: { borderBottomWidth: 1, borderColor: colors.border, maxHeight: 44 },
  tabRow: { flexDirection: 'row', paddingHorizontal: spacing.md },
  tab: { paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: colors.primary },
  // Members
  memberCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, marginBottom: 8 },
  memberAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  memberAvatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  memberName: { color: colors.text, fontWeight: '600', fontSize: 15 },
  memberRole: { color: colors.primary, fontSize: 11, marginTop: 2 },
  memberRight: { alignItems: 'flex-end', gap: 4 },
  xpText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  streakText: { color: colors.textMuted, fontSize: 12 },
  youTag: { color: colors.textMuted, fontWeight: '400', fontSize: 12 },
  dmBtn: { backgroundColor: colors.primary + '22', borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8, borderWidth: 1, borderColor: colors.primary + '55' },
  dmBtnText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  // Feed
  logCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderWidth: 1, borderColor: colors.border, marginBottom: 8 },
  logAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  logAvatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  logUser: { fontSize: 12, color: colors.textMuted, marginBottom: 3 },
  logDate: { fontSize: 11 },
  logTopic: { fontSize: 15, fontWeight: '700', color: colors.text },
  logSubject: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  logTime: { fontSize: 11, color: colors.textMuted, backgroundColor: colors.bg, padding: 4, borderRadius: 8 },
  // Leaderboard
  lbRow: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, marginBottom: 8 },
  lbRowYou: { borderColor: colors.primary + '66', backgroundColor: colors.primary + '11' },
  lbRank: { width: 32, textAlign: 'center', fontSize: 18, fontWeight: '700', color: colors.textMuted },
  // Chat
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: 4 },
  msgRowMe: { flexDirection: 'row-reverse' },
  msgAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  msgAvatarText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  msgSender: { fontSize: 11, color: colors.textMuted, marginBottom: 2, marginLeft: 2 },
  bubble: { borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
  bubbleMe: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: colors.bgElevated, borderBottomLeftRadius: 4 },
  bubbleText: { color: colors.text, fontSize: 15 },
  bubbleTextMe: { color: '#fff' },
  msgTime: { fontSize: 10, color: colors.textMuted, marginTop: 2, marginHorizontal: 4 },
  chatInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: spacing.md, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  chatInput: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 15, maxHeight: 100 },
  sendBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 16, justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  // Notes
  notesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, paddingBottom: 8 },
  notesTitleText: { color: colors.text, fontSize: 17, fontWeight: '700' },
  addNoteBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 14 },
  addNoteBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  noteCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 6, marginBottom: 10 },
  noteTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  noteContent: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  noteImage: { width: '100%', height: 200, borderRadius: radius.sm, marginTop: 6 },
  noteAuthor: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  noteInput: { backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 15 },
  noteModalActions: { flexDirection: 'row', gap: 10, padding: spacing.md, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  noteActionBtn: { flex: 1, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  noteActionBtnGhost: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border },
  noteActionBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  noteActionBtnGhostText: { color: colors.text, fontWeight: '600', fontSize: 15 },
  // Paper card in feed
  paperCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.primary + '44', backgroundColor: colors.primary + '08', marginBottom: 8 },
  paperCardTitle: { color: colors.text, fontWeight: '700', fontSize: 15, marginBottom: 4 },
  paperCardMeta: { color: colors.textMuted, fontSize: 12, marginBottom: 10 },
  paperSolveBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 8, alignItems: 'center' },
  paperSolveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  feedSectionLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  // DM modal
  dmHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  dmTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  // Shared
  empty: { alignItems: 'center', padding: 40 },
  emptyText: { color: colors.textMuted, textAlign: 'center', fontSize: 14 },
});

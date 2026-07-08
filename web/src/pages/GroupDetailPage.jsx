import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import {
  getGroupDetails, updateGroup,
  getGroupMessages, sendGroupMessage,
  getDirectMessages, sendDirectMessage,
  getGroupNotes, createGroupNote,
} from '../utils/api';
import useAuthStore from '../store/authStore';
import { useLang } from '../contexts/LangContext';

const TABS = ['Members', 'Study Feed', 'Leaderboard', 'Chat', 'Notes'];

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useLang();
  const [group, setGroup] = useState(null);
  const [tab, setTab] = useState('Members');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Edit group modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [editSaving, setEditSaving] = useState(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const chatLastId = useRef(0);
  const chatPollRef = useRef(null);
  const chatBottomRef = useRef(null);

  // DM state
  const [dmOpen, setDmOpen] = useState(false);
  const [dmTarget, setDmTarget] = useState(null); // { id, name }
  const [dmMessages, setDmMessages] = useState([]);
  const [dmInput, setDmInput] = useState('');
  const [dmSending, setDmSending] = useState(false);
  const dmLastId = useRef(0);
  const dmPollRef = useRef(null);
  const dmBottomRef = useRef(null);

  const [groupPapers, setGroupPapers] = useState([]);
  const [myPapers, setMyPapers] = useState([]);

  // Notes state
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteForm, setNoteForm] = useState({ title: '', content: '', image_data: '' });
  const [notePreview, setNotePreview] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);

  useEffect(() => {
    getGroupDetails(groupId)
      .then(({ data }) => {
        setGroup(data.group);
        setGroupPapers(data.group.pending_papers || []);
        setMyPapers(data.group.my_papers || []);
        setEditForm({ name: data.group.name, description: data.group.description || '' });
      })
      .catch(() => { toast.error('Failed to load group'); navigate('/groups'); })
      .finally(() => setLoading(false));
  }, [groupId]);

  // Chat polling — start when Chat tab is active
  useEffect(() => {
    if (tab === 'Chat' && group) {
      // Initial load
      getGroupMessages(groupId, 0).then(({ data }) => {
        setChatMessages(data.messages);
        if (data.messages.length) chatLastId.current = data.messages[data.messages.length - 1].id;
      }).catch(() => {});

      chatPollRef.current = setInterval(() => {
        getGroupMessages(groupId, chatLastId.current).then(({ data }) => {
          if (data.messages.length) {
            setChatMessages((prev) => [...prev, ...data.messages]);
            chatLastId.current = data.messages[data.messages.length - 1].id;
          }
        }).catch(() => {});
      }, 3000);
    } else {
      clearInterval(chatPollRef.current);
    }
    return () => clearInterval(chatPollRef.current);
  }, [tab, group]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Auto-scroll DM to bottom
  useEffect(() => {
    dmBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dmMessages]);

  // Notes load when Notes tab active
  useEffect(() => {
    if (tab === 'Notes' && group) {
      setNotesLoading(true);
      getGroupNotes(groupId).then(({ data }) => setNotes(data.notes)).catch(() => {}).finally(() => setNotesLoading(false));
    }
  }, [tab, group]);

  const copyCode = () => {
    navigator.clipboard.writeText(group.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEditSave = async () => {
    if (!editForm.name.trim()) return toast.error('Group name is required');
    setEditSaving(true);
    try {
      await updateGroup(groupId, { name: editForm.name.trim(), description: editForm.description.trim() });
      setGroup((g) => ({ ...g, name: editForm.name.trim(), description: editForm.description.trim() }));
      setEditOpen(false);
      toast.success('Group updated');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update group');
    } finally {
      setEditSaving(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    setChatSending(true);
    try {
      const { data } = await sendGroupMessage(groupId, chatInput.trim());
      setChatMessages((prev) => [...prev, data.message]);
      chatLastId.current = data.message.id;
      setChatInput('');
    } catch {
      toast.error('Failed to send message');
    } finally {
      setChatSending(false);
    }
  };

  // DM open
  const openDm = (member) => {
    setDmTarget(member);
    setDmMessages([]);
    dmLastId.current = 0;
    setDmOpen(true);
    // Load initial DMs
    getDirectMessages(member.id, 0).then(({ data }) => {
      setDmMessages(data.messages);
      if (data.messages.length) dmLastId.current = data.messages[data.messages.length - 1].id;
    }).catch(() => {});
    // Start polling
    clearInterval(dmPollRef.current);
    dmPollRef.current = setInterval(() => {
      getDirectMessages(member.id, dmLastId.current).then(({ data }) => {
        if (data.messages.length) {
          setDmMessages((prev) => [...prev, ...data.messages]);
          dmLastId.current = data.messages[data.messages.length - 1].id;
        }
      }).catch(() => {});
    }, 3000);
  };

  const closeDm = () => {
    clearInterval(dmPollRef.current);
    setDmOpen(false);
    setDmTarget(null);
    setDmMessages([]);
    setDmInput('');
  };

  const handleSendDm = async () => {
    if (!dmInput.trim() || !dmTarget) return;
    setDmSending(true);
    try {
      const { data } = await sendDirectMessage(dmTarget.id, dmInput.trim());
      setDmMessages((prev) => [...prev, data.message]);
      dmLastId.current = data.message.id;
      setDmInput('');
    } catch {
      toast.error('Failed to send message');
    } finally {
      setDmSending(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setNoteForm((f) => ({ ...f, image_data: ev.target.result }));
      setNotePreview(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateNote = async () => {
    if (!noteForm.title.trim()) return toast.error('Title is required');
    setNoteSubmitting(true);
    try {
      const { data } = await createGroupNote(groupId, noteForm);
      setNotes((prev) => [data.note, ...prev]);
      setNoteForm({ title: '', content: '', image_data: '' });
      setNotePreview('');
      setShowNoteForm(false);
      toast.success('Note created');
    } catch {
      toast.error('Failed to create note');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const fmtTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div style={s.page}><Navbar /><div style={s.loading}>{t('loading')}</div></div>;
  if (!group) return null;

  const members = group.members || [];
  const logs = group.recent_logs || [];
  const sortedMembers = [...members].sort((a, b) => b.xp - a.xp);
  const isAdmin = members.find((m) => m.id === user?.id)?.role === 'admin';

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        {/* Header */}
        <div style={s.header}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/groups')}>← {t('back')}</button>
          <div style={s.headerInfo}>
            <div style={s.groupIcon}>{group.name[0]?.toUpperCase()}</div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1 style={s.title}>{group.name}</h1>
                {isAdmin && (
                  <button
                    style={s.editIconBtn}
                    onClick={() => { setEditForm({ name: group.name, description: group.description || '' }); setEditOpen(true); }}
                    title="Edit group"
                  >✏️</button>
                )}
              </div>
              {group.description && <p style={s.sub}>{group.description}</p>}
            </div>
          </div>
          <div style={s.inviteBox}>
            <span style={s.inviteLabel}>{t('groups_invite_code')}</span>
            <div style={s.inviteRow}>
              <span style={s.inviteCode}>{group.invite_code}</span>
              <button className="btn btn-ghost btn-sm" onClick={copyCode} style={{ fontSize: 12 }}>
                {copied ? `✓ ${t('copied')}` : t('copy')}
              </button>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={s.actions}>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/study-log', { state: { group_id: group.id, group_name: group.name } })}>
            📖 {t('groups_log_study')}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/papers', { state: { group_id: group.id } })}>
            📝 {t('groups_papers')}
          </button>
        </div>

        {/* Tabs */}
        <div style={s.tabs}>
          {TABS.map((tabName) => (
            <button
              key={tabName}
              style={{ ...s.tab, ...(tab === tabName ? s.tabActive : {}) }}
              onClick={() => setTab(tabName)}
            >
              {t(`groups_${tabName.toLowerCase().replace(' ', '_')}`) || tabName}
            </button>
          ))}
        </div>

        {/* Members Tab */}
        {tab === 'Members' && (
          <div style={s.memberGrid}>
            {members.map((m) => (
              <div key={m.id} style={s.memberCard}>
                <div style={s.memberAvatar}>{m.name?.[0]?.toUpperCase() || '?'}</div>
                <div style={s.memberName}>{m.name} {m.id === user?.id && <span style={s.youBadge}>You</span>}</div>
                <div style={s.memberRole}>{m.role === 'admin' ? '★ Admin' : 'Member'}</div>
                <div style={s.memberStats}>
                  <div style={s.statBlock}><span style={s.statVal}>{m.xp}</span><span style={s.statLbl}>XP</span></div>
                  <div style={s.statBlock}><span style={s.statVal}>Lv {m.level}</span><span style={s.statLbl}>Level</span></div>
                  <div style={s.statBlock}><span style={s.statVal}>{m.streak}🔥</span><span style={s.statLbl}>Streak</span></div>
                </div>
                {m.id !== user?.id && (
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 10, fontSize: 12, width: '100%' }} onClick={() => openDm(m)}>
                    💬 DM
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Study Feed Tab */}
        {tab === 'Study Feed' && (
          <div style={s.feed}>
            {groupPapers.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#8888AA', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                  📝 Papers to Solve
                </div>
                {groupPapers.map((p) => (
                  <div key={p.assignment_id} style={{ ...s.logCard, borderColor: '#6C47FF44', background: '#6C47FF08', marginBottom: 8, flexWrap: 'wrap', gap: 10 }}>
                    <div style={s.logLeft}>
                      <div style={{ ...s.logAvatar, background: '#9B7BFF' }}>📄</div>
                      <div>
                        <div style={s.logUser}>{p.title}</div>
                        <div style={{ fontSize: 12, color: '#8888AA' }}>by {p.creator_name} · {p.question_count} questions{p.time_limit_minutes ? ` · ${p.time_limit_minutes} min` : ''}</div>
                      </div>
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate(`/papers/${p.paper_id}/solve/${p.assignment_id}`)}
                    >
                      Solve
                    </button>
                  </div>
                ))}
                <div style={{ height: 1, background: 'var(--border)', margin: '12px 0' }} />
              </div>
            )}
            {myPapers.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#8888AA', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                  📋 Papers I Created
                </div>
                {myPapers.map((p) => (
                  <div key={p.paper_id} style={{ ...s.logCard, borderColor: '#22C55E44', background: '#22C55E08', marginBottom: 8, flexWrap: 'wrap', gap: 10 }}>
                    <div style={s.logLeft}>
                      <div style={{ ...s.logAvatar, background: '#22C55E66' }}>📄</div>
                      <div>
                        <div style={s.logUser}>{p.title}</div>
                        <div style={{ fontSize: 12, color: '#8888AA' }}>
                          {p.question_count} questions{p.time_limit_minutes ? ` · ${p.time_limit_minutes} min` : ''} · {p.completed_count}/{p.total_assigned} solved
                        </div>
                      </div>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ fontSize: 12 }} onClick={() => navigate('/papers')}>
                      View →
                    </button>
                  </div>
                ))}
                <div style={{ height: 1, background: 'var(--border)', margin: '12px 0' }} />
              </div>
            )}
            {logs.length === 0 ? (
              <div style={s.empty}>{t('groups_no_logs')}</div>
            ) : (
              logs.map((log) => (
                <div key={log.id} style={s.logCard}>
                  <div style={s.logLeft}>
                    <div style={s.logAvatar}>{log.user_name?.[0]?.toUpperCase()}</div>
                    <div>
                      <div style={s.logUser}>{log.user_name} <span style={s.logDate}>{String(log.study_date).slice(0, 10)}</span></div>
                      <div style={s.logTopic}>{log.topic}</div>
                      {log.subject && <div style={s.logSubject}>{log.subject}</div>}
                    </div>
                  </div>
                  {log.time_spent_minutes > 0 && (
                    <span style={s.logTime}>{log.time_spent_minutes} min</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Leaderboard Tab */}
        {tab === 'Leaderboard' && (
          <div style={s.leaderboard}>
            {sortedMembers.map((m, i) => (
              <div key={m.id} style={{ ...s.lbRow, ...(m.id === user?.id ? s.lbRowYou : {}) }}>
                <span style={{ ...s.lbRank, ...(i === 0 ? { color: '#FFD700' } : i === 1 ? { color: '#C0C0C0' } : i === 2 ? { color: '#CD7F32' } : {}) }}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                </span>
                <div style={s.lbAvatar}>{m.name?.[0]?.toUpperCase()}</div>
                <div style={s.lbName}>{m.name} {m.id === user?.id && <span style={s.youBadge}>You</span>}</div>
                <div style={s.lbMeta}>
                  <span>Lv {m.level}</span>
                  <span style={s.lbXP}>{m.xp} XP</span>
                  <span>{m.streak}🔥</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Chat Tab */}
        {tab === 'Chat' && (
          <div style={s.chatWrap}>
            <div style={s.chatMessages}>
              {chatMessages.length === 0 && (
                <div style={s.chatEmpty}>{t('chat_no_messages')}</div>
              )}
              {chatMessages.map((msg) => {
                const isOwn = msg.user_id === user?.id;
                return (
                  <div key={msg.id} style={{ ...s.chatRow, justifyContent: isOwn ? 'flex-end' : 'flex-start' }}>
                    {!isOwn && <div style={s.chatAvatar}>{msg.user_name?.[0]?.toUpperCase()}</div>}
                    <div style={{ maxWidth: '70%' }}>
                      {!isOwn && <div style={s.chatSender}>{msg.user_name}</div>}
                      <div style={{ ...s.chatBubble, ...(isOwn ? s.chatBubbleOwn : s.chatBubbleOther) }}>
                        {msg.message}
                      </div>
                      <div style={{ ...s.chatTime, textAlign: isOwn ? 'right' : 'left' }}>{fmtTime(msg.created_at)}</div>
                    </div>
                    {isOwn && <div style={{ ...s.chatAvatar, background: '#9B7BFF' }}>{user?.name?.[0]?.toUpperCase()}</div>}
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>
            <div style={s.chatInputRow}>
              <input
                style={s.chatInput}
                placeholder={t('chat_type_message')}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendChat()}
              />
              <button className="btn btn-primary btn-sm" onClick={handleSendChat} disabled={chatSending || !chatInput.trim()}>
                {t('send')}
              </button>
            </div>
          </div>
        )}

        {/* Notes Tab */}
        {tab === 'Notes' && (
          <div>
            {!showNoteForm && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                <button className="btn btn-primary btn-sm" onClick={() => setShowNoteForm(true)}>
                  + {t('notes_add')}
                </button>
              </div>
            )}

            {showNoteForm && (
              <div style={s.noteForm}>
                <div style={s.field}>
                  <label style={s.label}>{t('notes_note_title')} *</label>
                  <input style={s.input} value={noteForm.title} onChange={(e) => setNoteForm((f) => ({ ...f, title: e.target.value }))} placeholder="Note title" />
                </div>
                <div style={s.field}>
                  <label style={s.label}>{t('notes_content')}</label>
                  <textarea style={{ ...s.input, minHeight: 80, resize: 'vertical' }} value={noteForm.content} onChange={(e) => setNoteForm((f) => ({ ...f, content: e.target.value }))} placeholder="Note content..." />
                </div>
                <div style={s.field}>
                  <label style={s.label}>{t('notes_image')}</label>
                  <input type="file" accept="image/*" capture="environment" onChange={handleImageSelect} style={{ fontSize: 13, color: '#AAAACC' }} />
                  {notePreview && <img src={notePreview} alt="preview" style={s.notePreview} />}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setShowNoteForm(false); setNotePreview(''); setNoteForm({ title: '', content: '', image_data: '' }); }}>{t('cancel')}</button>
                  <button className="btn btn-primary btn-sm" onClick={handleCreateNote} disabled={noteSubmitting}>
                    {noteSubmitting ? t('loading') : t('notes_create')}
                  </button>
                </div>
              </div>
            )}

            {notesLoading ? (
              <div style={s.empty}>{t('loading')}</div>
            ) : notes.length === 0 ? (
              <div style={s.empty}>{t('notes_no_notes')}</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {notes.map((note) => (
                  <div key={note.id} style={s.noteCard}>
                    <div style={s.noteHeader}>
                      <div style={s.noteAvatar}>{note.user_name?.[0]?.toUpperCase()}</div>
                      <div>
                        <div style={s.noteTitle}>{note.title}</div>
                        <div style={s.noteMeta}>{note.user_name} · {new Date(note.created_at).toLocaleDateString('en-IN')}</div>
                      </div>
                    </div>
                    {note.content && <div style={s.noteContent}>{note.content}</div>}
                    {note.image_data && <img src={note.image_data} alt="note" style={s.noteImg} />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Group Modal */}
      {editOpen && (
        <div style={s.modalOverlay} onClick={() => setEditOpen(false)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 800 }}>Edit Group</h3>
            <div style={s.field}>
              <label style={s.label}>Group Name *</label>
              <input style={s.input} value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div style={{ ...s.field, marginTop: 12 }}>
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 70, resize: 'vertical' }} value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditOpen(false)}>{t('cancel')}</button>
              <button className="btn btn-primary btn-sm" onClick={handleEditSave} disabled={editSaving}>
                {editSaving ? t('loading') : t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DM Modal */}
      {dmOpen && dmTarget && (
        <div style={s.modalOverlay} onClick={closeDm}>
          <div style={{ ...s.modal, width: 'min(480px, 95vw)', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>💬 {dmTarget.name}</h3>
              <button className="btn btn-ghost btn-sm" onClick={closeDm}>✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', minHeight: 200, maxHeight: 340, display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0' }}>
              {dmMessages.length === 0 && <div style={s.chatEmpty}>{t('chat_no_messages')}</div>}
              {dmMessages.map((msg) => {
                const isOwn = msg.from_id === user?.id;
                return (
                  <div key={msg.id} style={{ ...s.chatRow, justifyContent: isOwn ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '80%' }}>
                      <div style={{ ...s.chatBubble, ...(isOwn ? s.chatBubbleOwn : s.chatBubbleOther) }}>
                        {msg.message}
                      </div>
                      <div style={{ ...s.chatTime, textAlign: isOwn ? 'right' : 'left' }}>{fmtTime(msg.created_at)}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={dmBottomRef} />
            </div>
            <div style={{ ...s.chatInputRow, marginTop: 10 }}>
              <input
                style={s.chatInput}
                placeholder={t('chat_type_message')}
                value={dmInput}
                onChange={(e) => setDmInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendDm()}
              />
              <button className="btn btn-primary btn-sm" onClick={handleSendDm} disabled={dmSending || !dmInput.trim()}>
                {t('send')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg-base)' },
  container: { maxWidth: 860, margin: '0 auto', padding: '16px 16px' },
  loading: { textAlign: 'center', padding: 80, color: '#8888AA' },
  header: { marginBottom: 20 },
  headerInfo: { display: 'flex', alignItems: 'center', gap: 14, margin: '12px 0' },
  groupIcon: { width: 52, height: 52, borderRadius: 14, background: 'linear-gradient(135deg, #6C47FF, #9B7BFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 },
  title: { margin: 0, fontSize: 24, fontFamily: 'Sora', fontWeight: 800 },
  sub: { margin: '2px 0 0', color: '#8888AA', fontSize: 13 },
  editIconBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: '2px 4px', opacity: 0.7 },
  inviteBox: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 16px', display: 'inline-block' },
  inviteLabel: { fontSize: 11, color: '#8888AA', fontWeight: 600, textTransform: 'uppercase', display: 'block', marginBottom: 4 },
  inviteRow: { display: 'flex', alignItems: 'center', gap: 8 },
  inviteCode: { fontFamily: 'monospace', fontSize: 18, fontWeight: 800, letterSpacing: 2, color: '#6C47FF' },
  actions: { display: 'flex', gap: 8, marginBottom: 24 },
  tabs: { display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0, flexWrap: 'wrap' },
  tab: { padding: '10px 16px', background: 'none', border: 'none', color: '#8888AA', cursor: 'pointer', fontSize: 14, fontWeight: 600, borderBottom: '2px solid transparent', marginBottom: -1 },
  tabActive: { color: '#6C47FF', borderBottomColor: '#6C47FF' },
  memberGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 },
  memberCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, textAlign: 'center' },
  memberAvatar: { width: 52, height: 52, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, margin: '0 auto 10px' },
  memberName: { fontWeight: 700, fontSize: 15, marginBottom: 4 },
  memberRole: { fontSize: 12, color: '#6C47FF', marginBottom: 12 },
  memberStats: { display: 'flex', gap: 8, justifyContent: 'center' },
  statBlock: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  statVal: { fontWeight: 700, fontSize: 14 },
  statLbl: { fontSize: 10, color: '#8888AA', textTransform: 'uppercase' },
  youBadge: { background: '#6C47FF33', color: '#9B7BFF', fontSize: 10, padding: '1px 6px', borderRadius: 10, marginLeft: 4 },
  feed: { display: 'flex', flexDirection: 'column', gap: 10 },
  logCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  logLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  logAvatar: { width: 36, height: 36, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 },
  logUser: { fontSize: 13, fontWeight: 600, marginBottom: 2 },
  logDate: { color: '#8888AA', fontWeight: 400 },
  logTopic: { fontSize: 15, fontWeight: 700 },
  logSubject: { fontSize: 12, color: '#8888AA', marginTop: 2 },
  logTime: { fontSize: 12, color: '#8888AA', background: 'var(--bg-base)', padding: '3px 10px', borderRadius: 20 },
  empty: { textAlign: 'center', padding: 60, color: '#8888AA' },
  leaderboard: { display: 'flex', flexDirection: 'column', gap: 8 },
  lbRow: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 },
  lbRowYou: { borderColor: '#6C47FF55', background: '#6C47FF11' },
  lbRank: { width: 32, textAlign: 'center', fontWeight: 700, fontSize: 18 },
  lbAvatar: { width: 36, height: 36, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 },
  lbName: { flex: 1, fontWeight: 600 },
  lbMeta: { display: 'flex', gap: 16, fontSize: 13, color: '#8888AA' },
  lbXP: { fontWeight: 700, color: '#6C47FF' },
  // Chat
  chatWrap: { display: 'flex', flexDirection: 'column', height: 480, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14 },
  chatMessages: { flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 8 },
  chatEmpty: { textAlign: 'center', color: '#8888AA', padding: 40, fontSize: 14 },
  chatRow: { display: 'flex', alignItems: 'flex-end', gap: 8 },
  chatAvatar: { width: 30, height: 30, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 },
  chatSender: { fontSize: 11, color: '#8888AA', marginBottom: 3, paddingLeft: 4 },
  chatBubble: { padding: '8px 14px', borderRadius: 16, fontSize: 14, lineHeight: 1.5, wordBreak: 'break-word' },
  chatBubbleOwn: { background: '#6C47FF', color: '#fff', borderBottomRightRadius: 4 },
  chatBubbleOther: { background: 'var(--bg-base)', border: '1px solid var(--border)', borderBottomLeftRadius: 4 },
  chatTime: { fontSize: 10, color: '#8888AA', marginTop: 3, paddingLeft: 4, paddingRight: 4 },
  chatInputRow: { display: 'flex', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--border)' },
  chatInput: { flex: 1, padding: '8px 14px', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, color: 'inherit', fontSize: 14 },
  // Notes
  noteForm: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, marginBottom: 20 },
  noteCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 },
  noteHeader: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 },
  noteAvatar: { width: 32, height: 32, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 },
  noteTitle: { fontWeight: 700, fontSize: 15 },
  noteMeta: { fontSize: 12, color: '#8888AA', marginTop: 2 },
  noteContent: { fontSize: 14, lineHeight: 1.6, color: '#CCCCDD', marginBottom: 10 },
  noteImg: { maxWidth: '100%', borderRadius: 10, marginTop: 8 },
  notePreview: { maxWidth: 120, borderRadius: 8, marginTop: 8 },
  // Modals
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  modal: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, width: 'min(440px, 95vw)' },
  field: { display: 'flex', flexDirection: 'column' },
  label: { fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#AAAACC' },
  input: { padding: '10px 14px', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, color: 'inherit', fontSize: 14 },
};

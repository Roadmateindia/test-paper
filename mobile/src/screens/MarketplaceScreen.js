import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMarketPapers, getMyMarketPapers, getPurchasedPapers, buyMarketPaper } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

const STATUS_COLORS = {
  published: colors.success || '#22C55E',
  pending: '#F59E0B',
  rejected: '#EF4444',
  draft: colors.textMuted,
};
const STATUS_LABELS = { published: 'Published', pending: 'Pending Review', rejected: 'Rejected', draft: 'Draft' };

export default function MarketplaceScreen({ navigation }) {
  const [tab, setTab] = useState('browse');
  const [papers, setPapers] = useState([]);
  const [myPapers, setMyPapers] = useState([]);
  const [purchased, setPurchased] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [buying, setBuying] = useState(null);

  const loadBrowse = useCallback(async () => {
    try {
      const r = await getMarketPapers({ search });
      setPapers(r.data.papers);
    } catch {}
  }, [search]);

  const loadMine = useCallback(async () => {
    try { const r = await getMyMarketPapers(); setMyPapers(r.data.papers); } catch {}
  }, []);

  const loadPurchased = useCallback(async () => {
    try { const r = await getPurchasedPapers(); setPurchased(r.data.papers); } catch {}
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    if (tab === 'browse') await loadBrowse();
    else if (tab === 'mine') await loadMine();
    else await loadPurchased();
    setLoading(false);
  }, [tab, loadBrowse, loadMine, loadPurchased]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleBuy = async (paper) => {
    Alert.alert(
      'Confirm Purchase',
      `Buy "${paper.title}" for ${paper.price > 0 ? `₹${paper.price}` : 'Free'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: paper.price > 0 ? `Buy ₹${paper.price}` : 'Get Free',
          onPress: async () => {
            setBuying(paper.id);
            try {
              await buyMarketPaper(paper.id);
              Alert.alert('Purchased!', 'Paper added to your purchases.');
              loadBrowse();
            } catch (e) {
              Alert.alert('Error', e.response?.data?.message || 'Failed to purchase');
            } finally { setBuying(null); }
          },
        },
      ]
    );
  };

  const currentList = tab === 'browse' ? papers : tab === 'mine' ? myPapers : purchased;

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.title}>Marketplace</Text>
          <Text style={s.sub}>Buy & sell question papers • 70% earnings</Text>
        </View>
        <TouchableOpacity style={s.createBtn} onPress={() => navigation.navigate('CreateMarketPaper')}>
          <Text style={s.createBtnText}>+ Create</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {[['browse', 'Browse'], ['purchased', 'Purchased'], ['mine', 'My Papers']].map(([v, l]) => (
          <TouchableOpacity key={v} style={[s.tab, tab === v && s.tabActive]} onPress={() => setTab(v)}>
            <Text style={[s.tabText, tab === v && s.tabTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search */}
      {tab === 'browse' && (
        <View style={s.searchWrap}>
          <TextInput
            style={s.search}
            placeholder="Search by title or subject…"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            onSubmitEditing={loadBrowse}
          />
        </View>
      )}

      {/* List */}
      {loading ? (
        <View style={s.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : (
        <ScrollView
          contentContainerStyle={s.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          {currentList.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyText}>
                {tab === 'browse' ? 'No papers yet. Be the first to create one!'
                  : tab === 'purchased' ? 'No purchases yet. Browse papers above.'
                  : "You haven't created any papers yet."}
              </Text>
              {tab === 'mine' && (
                <TouchableOpacity style={s.emptyBtn} onPress={() => navigation.navigate('CreateMarketPaper')}>
                  <Text style={s.emptyBtnText}>Create your first paper</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : currentList.map(paper => (
            <PaperCard
              key={paper.id}
              paper={paper}
              tab={tab}
              buying={buying}
              onBuy={() => handleBuy(paper)}
              onSolve={() => navigation.navigate('MarketSolve', { paperId: paper.id, title: paper.title })}
              onManage={() => navigation.navigate('CreateMarketPaper', { editId: paper.id })}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function PaperCard({ paper, tab, buying, onBuy, onSolve, onManage }) {
  const st = paper.status || (paper.is_published ? 'published' : 'draft');
  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>{paper.title}</Text>
          {paper.subject ? <Text style={s.cardSubject}>{paper.subject}</Text> : null}
        </View>
        <View style={s.priceBox}>
          <Text style={s.price}>{parseFloat(paper.price) > 0 ? `₹${parseFloat(paper.price).toFixed(0)}` : 'Free'}</Text>
          <Text style={s.qCount}>{paper.questions_count} Qs</Text>
        </View>
      </View>
      {paper.description ? <Text style={s.desc} numberOfLines={2}>{paper.description}</Text> : null}
      <View style={s.meta}>
        {paper.creator_name ? <Text style={s.metaText}>by {paper.creator_name}</Text> : null}
        {paper.total_sales != null ? <Text style={s.metaText}>{paper.total_sales} sales</Text> : null}
        {paper.purchased_at ? <Text style={s.metaText}>Bought {new Date(paper.purchased_at).toLocaleDateString()}</Text> : null}
      </View>

      {tab === 'browse' && (
        paper.is_purchased
          ? <TouchableOpacity style={s.btnSuccess} onPress={onSolve}><Text style={s.btnText}>Solve Paper</Text></TouchableOpacity>
          : <TouchableOpacity style={[s.btnPrimary, buying === paper.id && s.btnDisabled]}
              disabled={buying === paper.id} onPress={onBuy}>
              <Text style={s.btnText}>{buying === paper.id ? '…' : parseFloat(paper.price) > 0 ? `Buy ₹${parseFloat(paper.price).toFixed(0)}` : 'Get Free'}</Text>
            </TouchableOpacity>
      )}
      {tab === 'purchased' && (
        <TouchableOpacity style={s.btnPrimary} onPress={onSolve}><Text style={s.btnText}>Solve Paper</Text></TouchableOpacity>
      )}
      {tab === 'mine' && (
        <View style={s.mineRow}>
          <View style={[s.statusBadge, { backgroundColor: STATUS_COLORS[st] + '22', borderColor: STATUS_COLORS[st] + '55' }]}>
            <Text style={[s.statusText, { color: STATUS_COLORS[st] }]}>{STATUS_LABELS[st] || st}</Text>
          </View>
          {paper.admin_note ? <Text style={s.noteText}>⚠ {paper.admin_note}</Text> : null}
          <TouchableOpacity style={s.btnOutline} onPress={onManage}><Text style={s.btnOutlineText}>Manage</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  createBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.md },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  tabs: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: 8, marginBottom: 8 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: '#fff' },
  searchWrap: { paddingHorizontal: spacing.lg, marginBottom: 8 },
  search: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 10, color: colors.text, fontSize: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: spacing.lg, paddingTop: 4, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  emptyBtn: { marginTop: 16, backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md },
  emptyBtnText: { color: '#fff', fontWeight: '700' },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 10 },
  cardTop: { flexDirection: 'row', gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, lineHeight: 22 },
  cardSubject: { fontSize: 12, color: '#8B6FFF', marginTop: 2 },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 18, fontWeight: '800', color: colors.text },
  qCount: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  desc: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  metaText: { fontSize: 11, color: colors.textMuted },
  btnPrimary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  btnSuccess: { backgroundColor: '#22C55E', borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnOutline: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 14 },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  mineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  statusBadge: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  noteText: { fontSize: 11, color: '#EF4444', flex: 1 },
});

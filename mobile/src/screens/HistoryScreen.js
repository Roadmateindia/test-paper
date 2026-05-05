import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUserTests } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function HistoryScreen({ navigation }) {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const loadTests = (status) => {
    setLoading(true);
    getUserTests({ limit: 50, status: status === 'all' ? undefined : status })
      .then(r => setTests(r.data.tests))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadTests(filter); }, [filter]);

  const FilterBtn = ({ label, value }) => (
    <TouchableOpacity
      style={[styles.filterBtn, filter === value && styles.filterBtnActive]}
      onPress={() => setFilter(value)}
    >
      <Text style={[styles.filterBtnText, filter === value && styles.filterBtnTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderItem = ({ item }) => {
    const scoreColor = item.score >= 70 ? colors.success : item.score >= 40 ? colors.warning : colors.danger;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => item.status === 'completed' && navigation.navigate('Result', { testId: item.id })}
        activeOpacity={item.status === 'completed' ? 0.7 : 1}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.title || 'Practice Test'}</Text>
          <Text style={styles.cardMeta}>
            {item.total_questions} Q · {item.time_limit_minutes} min · {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.cardRight}>
          {item.score != null && (
            <Text style={[styles.score, { color: scoreColor }]}>{parseFloat(item.score).toFixed(0)}%</Text>
          )}
          <View style={[styles.badge, { backgroundColor: item.status === 'completed' ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)' }]}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: item.status === 'completed' ? colors.success : colors.warning }}>
              {item.status}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.filters}>
        <FilterBtn label="All" value="all" />
        <FilterBtn label="Completed" value="completed" />
        <FilterBtn label="Active" value="active" />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={tests}
          keyExtractor={t => t.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>📝</Text>
              <Text style={styles.emptyText}>No tests found</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('Dashboard')}>
                <Text style={styles.emptyBtnText}>Take a Test</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={renderItem}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  filters: { flexDirection: 'row', gap: 8, padding: spacing.md, paddingBottom: 0 },
  filterBtn: {
    paddingVertical: 8, paddingHorizontal: 16,
    borderRadius: 100, borderWidth: 1, borderColor: colors.border,
  },
  filterBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterBtnText: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  filterBtnTextActive: { color: 'white' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: spacing.md, gap: 10 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { color: colors.textMuted, fontSize: 16 },
  emptyBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 24 },
  emptyBtnText: { color: 'white', fontWeight: '700' },
  card: {
    backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  cardTitle: { fontWeight: '600', color: colors.text, fontSize: 14 },
  cardMeta: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  cardRight: { alignItems: 'flex-end', gap: 6 },
  score: { fontSize: 20, fontWeight: '800' },
  badge: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 100 },
});

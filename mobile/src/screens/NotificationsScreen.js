import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getNotifications, markAllNotificationsRead } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

const TYPE_ICON = {
  broadcast: '📢',
  group_message: '👥',
  direct_message: '💬',
  revision: '🔄',
  test_result: '📊',
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await getNotifications();
        setNotifications(data.notifications || []);
        if (data.unread_count > 0) markAllNotificationsRead().catch(() => {});
      } catch {}
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={notifications}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={[styles.list, notifications.length === 0 && styles.listEmpty]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyTitle}>No notifications</Text>
            <Text style={styles.emptySub}>You're all caught up!</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.item, !item.is_read && styles.itemUnread]}>
            <Text style={styles.typeIcon}>{TYPE_ICON[item.type] || '🔔'}</Text>
            <View style={styles.itemBody}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemText}>{item.body}</Text>
              <Text style={styles.itemTime}>
                {new Date(item.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                })}
              </Text>
            </View>
            {!item.is_read && <View style={styles.unreadDot} />}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  list: { padding: spacing.md, gap: 8 },
  listEmpty: { flex: 1 },
  item: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: colors.bgCard, borderRadius: radius.md,
    padding: 14, borderWidth: 1, borderColor: colors.border,
  },
  itemUnread: { borderColor: colors.primary },
  typeIcon: { fontSize: 22, marginTop: 1 },
  itemBody: { flex: 1 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 3 },
  itemText: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  itemTime: { fontSize: 11, color: colors.textMuted, marginTop: 5 },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.primary, marginTop: 4, flexShrink: 0,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyIcon: { fontSize: 52 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 14, color: colors.textMuted },
});

import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { timeAgo } from '@/lib/format';
import {
  formatMoney,
  getBalances,
  ME,
  myEffect,
  type Expense,
  type Group,
  type Payment,
} from '@/lib/ledger';
import { useStore } from '@/lib/store';
import { fonts, type Colors } from './theme';
import { Avatar, Empty, ExpenseBadge, GroupBadge } from './ui';
import { useStyles, useTheme } from './appearance';

export function GroupRow({ group }: { group: Group }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { expenses, payments } = useStore();
  const count = expenses.filter((e) => e.groupId === group.id).length;
  const mine = getBalances(group, expenses, payments).get(ME) ?? 0;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/group/[id]', params: { id: group.id } })}
      accessibilityRole="button"
      style={styles.groupRow}
    >
      <GroupBadge icon={group.icon} />
      <View style={styles.main}>
        <Text style={styles.title} numberOfLines={1}>
          {group.name}
        </Text>
        <Text style={styles.sub}>
          {plural(group.members.length, 'member')} · {plural(count, 'expense')}
        </Text>
      </View>
      {mine === 0 ? (
        <Text style={styles.settled}>settled up</Text>
      ) : (
        <View style={styles.end}>
          <Text style={styles.hint}>{mine > 0 ? "you're owed" : 'you owe'}</Text>
          <Text style={[styles.amount, { color: mine > 0 ? colors.accent : colors.negative }]}>
            {formatMoney(Math.abs(mine))}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** The latest expenses and payments across all groups. */
export function ActivityList({ limit }: { limit?: number }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { expenses, payments, groups, nameOf } = useStore();
  const items: (Expense | Payment)[] = [...expenses, ...payments]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);

  if (items.length === 0) return <Empty>Nothing has happened yet.</Empty>;

  return (
    <View style={styles.list}>
      {items.map((item) => {
        const group = groups.find((g) => g.id === item.groupId);
        const actor = 'paidBy' in item ? item.paidBy : item.from;
        const actorName = nameOf(item.groupId, actor);

        let headline: string;
        let detail: string;
        let color = colors.muted;
        if ('paidBy' in item) {
          headline = `paid for “${item.description}”`;
          const effect = myEffect(item);
          if (effect > 0) {
            detail = `You get back ${formatMoney(effect)}`;
            color = colors.accent;
          } else if (effect < 0) {
            detail = `You owe ${formatMoney(-effect)}`;
            color = colors.negative;
          } else {
            detail = 'Nothing owed by you';
          }
        } else {
          const to = item.to === ME ? 'you' : nameOf(item.groupId, item.to);
          headline = `paid ${to} ${formatMoney(item.amountCents)}`;
          detail = group?.name ?? '';
        }

        return (
          <View key={item.id} style={styles.activity}>
            {'paidBy' in item ? (
              <ExpenseBadge description={item.description} size={36} />
            ) : (
              <Avatar group={group} id={actor} name={actorName} />
            )}
            <View style={styles.main}>
              <Text style={styles.headline}>
                <Text style={styles.strong}>{actorName}</Text> {headline}
              </Text>
              <Text style={[styles.detail, { color }]}>
                {detail} · {timeAgo(item.createdAt)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    groupRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 18,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    main: { flex: 1, gap: 2 },
    end: { alignItems: 'flex-end', gap: 2 },
    title: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
    sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
    hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
    amount: { fontFamily: fonts.semi, fontSize: 15 },
    settled: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
    list: { gap: 14 },
    activity: { flexDirection: 'row', gap: 12 },
    headline: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.text },
    strong: { fontFamily: fonts.semi },
    detail: { fontFamily: fonts.medium, fontSize: 13 },
  });

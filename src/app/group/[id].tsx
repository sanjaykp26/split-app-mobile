import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { expenseIcon, Icon } from '@/components/icons';
import { plural } from '@/components/rows';
import { colors, fonts } from '@/components/theme';
import {
  Avatar,
  Button,
  Card,
  confirm,
  Empty,
  goBack,
  GroupBadge,
  Header,
  RoundButton,
  Screen,
  Segmented,
} from '@/components/ui';
import { longDay, shortDay, toDay } from '@/lib/format';
import { formatMoney, getBalances, ME, myEffect, simplifyDebts } from '@/lib/ledger';
import { useStore } from '@/lib/store';

type Tab = 'expenses' | 'balances' | 'totals';

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { groups, myName, nameOf } = store;
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<Tab>('expenses');

  const group = groups.find((g) => g.id === id);
  if (!group) {
    return (
      <Screen>
        <Header title="Group not found" />
      </Screen>
    );
  }

  const expenses = store.expenses
    .filter((e) => e.groupId === group.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const payments = store.payments.filter((p) => p.groupId === group.id);
  const balances = getBalances(group, expenses, payments);
  const transfers = simplifyDebts(balances);
  const mine = balances.get(ME) ?? 0;
  const myTransfers = transfers.filter((t) => t.from === ME || t.to === ME);
  const total = expenses.reduce((sum, e) => sum + e.amountCents, 0);
  const days = [...new Set(expenses.map((e) => e.date))];

  const remind = () => {
    const lines = myTransfers
      .filter((t) => t.to === ME)
      .map((t) => `${nameOf(group.id, t.from)}: ${formatMoney(t.amountCents)}`);
    const message = `Reminder for ${group.name}. Still to be paid to ${myName || 'me'}:\n${lines.join('\n')}`;
    Share.share({ message }).catch(() =>
      // Browsers without a share sheet: show the text so it can be copied.
      window.prompt('Copy this reminder', message)
    );
  };

  return (
    <Screen
      floating={
        <Pressable
          onPress={() => router.push({ pathname: '/add-expense', params: { groupId: group.id } })}
          accessibilityRole="button"
          style={[styles.fab, { bottom: insets.bottom + 24 }]}
        >
          <Icon name="plus" color="#FFFFFF" width={2.4} />
          <Text style={styles.fabText}>Add expense</Text>
        </Pressable>
      }
    >
      <View style={styles.between}>
        <RoundButton icon="back" label="Back" onPress={goBack} />
        <RoundButton
          icon="dots"
          label="Group settings"
          onPress={() => router.push({ pathname: '/group-form', params: { id: group.id } })}
        />
      </View>

      <View style={styles.title}>
        <GroupBadge icon={group.icon} size={56} />
        <View style={styles.flex}>
          <Text style={styles.name}>{group.name}</Text>
          <Text style={styles.sub}>
            {plural(group.members.length, 'member')} · {formatMoney(total)} total
          </Text>
        </View>
      </View>

      <Card>
        <View style={styles.between}>
          <Text style={styles.summaryLabel}>
            {mine > 0 ? "You're owed overall" : mine < 0 ? 'You owe overall' : "You're settled up"}
          </Text>
          <Text style={[styles.summary, { color: mine < 0 ? colors.negative : colors.accent }]}>
            {formatMoney(Math.abs(mine))}
          </Text>
        </View>
        {myTransfers.map((t) => (
          <View key={`${t.from}-${t.to}`} style={styles.between}>
            <Text style={styles.line}>
              {t.to === ME
                ? `${nameOf(group.id, t.from)} owes you`
                : `You owe ${nameOf(group.id, t.to)}`}
            </Text>
            <Text
              style={[styles.lineAmount, { color: t.to === ME ? colors.accent : colors.negative }]}
            >
              {formatMoney(t.amountCents)}
            </Text>
          </View>
        ))}
        <View style={styles.actions}>
          <Button
            label="Settle up"
            style={styles.flex}
            disabled={transfers.length === 0}
            onPress={() => router.push({ pathname: '/settle/[id]', params: { id: group.id } })}
          />
          <Button
            label="Remind"
            variant="outline"
            style={styles.flex}
            disabled={!myTransfers.some((t) => t.to === ME)}
            onPress={remind}
          />
        </View>
      </Card>

      <Segmented
        value={view}
        onChange={setView}
        options={[
          ['expenses', 'Expenses'],
          ['balances', 'Balances'],
          ['totals', 'Totals'],
        ]}
      />

      {view === 'expenses' && (
        <View>
          {expenses.length === 0 && payments.length === 0 && <Empty>No expenses yet.</Empty>}
          {days.map((day) => (
            <View key={day}>
              <Text style={styles.day}>{longDay(day)}</Text>
              {expenses
                .filter((e) => e.date === day)
                .map((expense) => {
                  const effect = myEffect(expense);
                  return (
                    <Pressable
                      key={expense.id}
                      style={styles.row}
                      accessibilityRole="button"
                      accessibilityHint="Deletes this expense after asking"
                      onPress={() =>
                        confirm(
                          `Delete “${expense.description}”?`,
                          'Balances are recalculated without it.',
                          'Delete',
                          () => store.deleteExpense(expense.id)
                        )
                      }
                    >
                      <View style={styles.rowIcon}>
                        <Icon name={expenseIcon(expense.description)} color={colors.text} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {expense.description}
                        </Text>
                        <Text style={styles.sub}>
                          {nameOf(group.id, expense.paidBy)} paid{' '}
                          {formatMoney(expense.amountCents)}
                        </Text>
                      </View>
                      <View style={styles.end}>
                        <Text style={styles.hint}>
                          {effect > 0 ? 'you lent' : effect < 0 ? 'you borrowed' : 'not involved'}
                        </Text>
                        {effect !== 0 && (
                          <Text
                            style={[
                              styles.lineAmount,
                              { color: effect > 0 ? colors.accent : colors.negative },
                            ]}
                          >
                            {formatMoney(Math.abs(effect))}
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
            </View>
          ))}
          {payments.length > 0 && <Text style={styles.day}>Payments</Text>}
          {payments.map((payment) => (
            <Pressable
              key={payment.id}
              style={styles.row}
              accessibilityRole="button"
              accessibilityHint="Deletes this payment after asking"
              onPress={() =>
                confirm('Delete this payment?', 'The debt comes back.', 'Delete', () =>
                  store.deletePayment(payment.id)
                )
              }
            >
              <View style={styles.rowIcon}>
                <Icon name="swap" color={colors.accentDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>
                  {nameOf(group.id, payment.from)} paid{' '}
                  {payment.to === ME ? 'you' : nameOf(group.id, payment.to)}
                </Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {{ upi: 'UPI', cash: 'Cash', bank: 'Bank transfer' }[payment.method]} ·{' '}
                  {shortDay(toDay(new Date(payment.createdAt)))}
                  {payment.note ? ` · ${payment.note}` : ''}
                </Text>
              </View>
              <Text style={styles.rowTitle}>{formatMoney(payment.amountCents)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {view !== 'expenses' && (
        <Card>
          {group.members.map((member) => {
            const value =
              view === 'balances'
                ? (balances.get(member.id) ?? 0)
                : expenses.reduce((sum, e) => sum + (e.shares[member.id] ?? 0), 0);
            const paid = expenses
              .filter((e) => e.paidBy === member.id)
              .reduce((sum, e) => sum + e.amountCents, 0);
            return (
              <View key={member.id} style={styles.person}>
                <Avatar group={group} id={member.id} name={member.name} size={32} />
                <View style={styles.flex}>
                  <Text style={styles.rowTitle}>{member.name}</Text>
                  <Text style={styles.sub}>
                    {view === 'totals'
                      ? `paid ${formatMoney(paid)}`
                      : value > 0
                        ? 'gets back'
                        : value < 0
                          ? 'owes'
                          : 'settled up'}
                  </Text>
                </View>
                <View style={styles.end}>
                  {view === 'totals' && <Text style={styles.hint}>share</Text>}
                  <Text
                    style={[
                      styles.lineAmount,
                      view === 'balances' &&
                        value !== 0 && { color: value > 0 ? colors.accent : colors.negative },
                    ]}
                  >
                    {formatMoney(Math.abs(value))}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.5, color: colors.text },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  summaryLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  summary: { fontFamily: fonts.display, fontSize: 24 },
  line: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  lineAmount: { fontFamily: fonts.semi, fontSize: 14, color: colors.text },
  actions: { flexDirection: 'row', gap: 10 },
  day: {
    fontFamily: fonts.semi,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.muted,
    paddingVertical: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
  end: { alignItems: 'flex-end', gap: 2 },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fab: {
    position: 'absolute',
    right: 20,
    height: 52,
    paddingLeft: 16,
    paddingRight: 20,
    borderRadius: 26,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    boxShadow: '0px 10px 24px rgba(15, 42, 36, 0.3)',
  },
  fabText: { fontFamily: fonts.semi, fontSize: 15, color: '#FFFFFF' },
});

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '@/components/icons';
import { fonts, type Colors } from '@/components/theme';
import { Avatar, Button, Empty, Field, goBack, Header, Heading, Screen } from '@/components/ui';
import {
  formatMoney,
  getBalances,
  ME,
  parseAmount,
  simplifyDebts,
  type PaymentMethod,
} from '@/lib/ledger';
import { newId, useStore } from '@/lib/store';
import { useStyles, useTheme } from '@/components/appearance';

const METHODS: [PaymentMethod, string][] = [
  ['upi', 'UPI'],
  ['cash', 'Cash'],
  ['bank', 'Bank transfer'],
];

export default function SettleUp() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { groups, expenses, payments, nameOf, addPayment, saving } = useStore();
  const [paymentId] = useState(newId);
  const [selected, setSelected] = useState<string | null>(null);
  /** Null until edited, meaning the full amount. */
  const [partial, setPartial] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const [note, setNote] = useState('');

  const group = groups.find((g) => g.id === id);
  const transfers = group
    ? simplifyDebts(getBalances(group, expenses, payments))
        // Payments involving you come first.
        .sort((a, b) => Number(b.from === ME || b.to === ME) - Number(a.from === ME || a.to === ME))
    : [];

  if (!group || transfers.length === 0) {
    return (
      <Screen>
        <Header title="Settle up" subtitle={group?.name} />
        <Empty>Nothing to settle. Everyone is square.</Empty>
      </Screen>
    );
  }

  const key = (t: { from: string; to: string }) => `${t.from}>${t.to}`;
  const current = transfers.find((t) => key(t) === selected) ?? transfers[0];
  const text = partial ?? (current.amountCents / 100).toFixed(2);
  const cents = parseAmount(text);
  const tooMuch = cents !== null && cents > current.amountCents;
  const valid = cents !== null && !tooMuch;

  const payerName = nameOf(group.id, current.from);
  const payeeName = current.to === ME ? 'you' : nameOf(group.id, current.to);

  const record = async () => {
    if (!valid) return;
    const saved = await addPayment({
      id: paymentId,
      groupId: group.id,
      from: current.from,
      to: current.to,
      amountCents: cents,
      method,
      note: note.trim(),
    });
    if (saved) goBack();
  };

  return (
    <Screen
      footer={
        <Button
          label={valid ? `Record ${formatMoney(cents)} payment` : 'Record payment'}
          onPress={record}
          disabled={!valid || saving}
        />
      }
    >
      <Header title="Settle up" subtitle={group.name} />

      <View style={styles.notice}>
        <Icon name="swap" color={colors.accentDark} />
        <Text style={styles.noticeText}>
          Debts are simplified: {transfers.length}{' '}
          {transfers.length === 1 ? 'payment settles' : 'payments settle'} the whole group.
        </Text>
      </View>

      <Heading>Which payment?</Heading>
      {transfers.map((t) => {
        const on = key(t) === key(current);
        // Show the other person: whoever is not you.
        const other = t.from === ME ? t.to : t.from;
        const name = nameOf(group.id, other);
        return (
          <Pressable
            key={key(t)}
            onPress={() => {
              setSelected(key(t));
              setPartial(null);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.row, on && styles.rowOn]}
          >
            <Avatar group={group} id={other} name={name} />
            <View style={styles.flex}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.sub}>
                {t.to === ME
                  ? 'owes you'
                  : t.from === ME
                    ? 'you owe them'
                    : `owes ${nameOf(group.id, t.to)}`}
              </Text>
            </View>
            <Text
              style={[styles.amount, { color: t.from === ME ? colors.negative : colors.accent }]}
            >
              {formatMoney(t.amountCents)}
            </Text>
          </Pressable>
        );
      })}

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>
          {payerName} {current.from === ME ? 'pay' : 'pays'} {payeeName}
        </Text>
        <View style={styles.heroRow}>
          <Text style={styles.heroAmount}>₹</Text>
          <TextInput
            style={[styles.heroAmount, styles.heroInput, { width: Math.max(text.length, 1) * 24 + 8 }]}
            value={text}
            onChangeText={setPartial}
            keyboardType="decimal-pad"
            selectTextOnFocus
            accessibilityLabel="Payment amount"
          />
        </View>
        <Text style={styles.heroLabel}>
          {tooMuch
            ? `That is more than the ${formatMoney(current.amountCents)} owed`
            : 'Tap to edit for a partial payment'}
        </Text>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>Paid via</Text>
        <View style={styles.methods}>
          {METHODS.map(([value, label]) => (
            <Pressable
              key={value}
              onPress={() => setMethod(value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: method === value }}
              style={[styles.method, method === value && styles.methodOn]}
            >
              <Text style={[styles.methodText, method === value && styles.methodTextOn]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Field
        label="Note (optional)"
        placeholder="e.g. UPI ref or a thank-you"
        value={note}
        onChangeText={setNote}
        maxLength={80}
      />
    </Screen>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    block: { gap: 6 },
    notice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.accentSoft,
      borderRadius: 14,
      padding: 12,
    },
    noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.accentDark },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 60,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: colors.cardBorder,
      backgroundColor: colors.card,
    },
    rowOn: { borderColor: colors.accent },
    name: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
    sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
    amount: { fontFamily: fonts.semi, fontSize: 15 },
    hero: {
      backgroundColor: colors.ink,
      borderRadius: 22,
      padding: 18,
      alignItems: 'center',
      gap: 4,
    },
    heroLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.onInk },
    heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    heroAmount: { fontFamily: fonts.display, fontSize: 40, color: '#FFFFFF' },
    heroInput: { padding: 0, maxWidth: 260 },
    label: { fontFamily: fonts.semi, fontSize: 13, color: colors.label },
    methods: { flexDirection: 'row', gap: 8 },
    method: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    methodOn: { backgroundColor: colors.ink, borderColor: colors.ink },
    methodText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
    methodTextOn: { fontFamily: fonts.semi, color: '#FFFFFF' },
  });

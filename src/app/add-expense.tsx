import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '@/components/icons';
import { fonts, type Colors } from '@/components/theme';
import {
  Avatar,
  Button,
  Card,
  confirm,
  Empty,
  Field,
  goBack,
  Header,
  Heading,
  Screen,
  Segmented,
} from '@/components/ui';
import { shiftDay, shortDay, toDay } from '@/lib/format';
import {
  formatMoney,
  ME,
  parseAmount,
  splitByWeight,
  type Expense,
  type Group,
} from '@/lib/ledger';
import { newId, useStore } from '@/lib/store';
import { useStyles, useTheme } from '@/components/appearance';

type Mode = 'equal' | 'exact' | 'percent';

export default function AddExpense() {
  // With an expenseId the screen edits that expense instead of adding one.
  const { groupId, expenseId } = useLocalSearchParams<{ groupId?: string; expenseId?: string }>();
  const { groups, expenses } = useStore();
  const [picked, setPicked] = useState(groupId);
  const expense = expenses.find((e) => e.id === expenseId);
  const group = expense
    ? groups.find((g) => g.id === expense.groupId)
    : (groups.find((g) => g.id === picked) ?? groups[0]);

  if (expenseId && !expense) {
    return (
      <Screen>
        <Header title="Expense not found" icon="close" />
      </Screen>
    );
  }

  if (!group) {
    return (
      <Screen>
        <Header title="Add expense" icon="close" />
        <Empty>Expenses belong to a group. Create one first.</Empty>
        <Button label="Create a group" onPress={() => router.replace('/group-form')} />
      </Screen>
    );
  }

  // The key resets the form when the group changes, as the members differ.
  return (
    <ExpenseForm
      key={expense?.id ?? group.id}
      expense={expense}
      group={group}
      groups={groups}
      onPickGroup={setPicked}
    />
  );
}

/** The saved split as form values. Percentages aren't stored, so uneven splits open as exact. */
function savedSplit(expense: Expense, group: Group) {
  const included = group.members.filter((m) => m.id in expense.shares);
  const even = splitByWeight(
    expense.amountCents,
    included.map(() => 1)
  );
  const equal = included.every((m, i) => expense.shares[m.id] === even[i]);
  return {
    mode: (equal ? 'equal' : 'exact') as Mode,
    left: group.members.filter((m) => !(m.id in expense.shares)).map((m) => m.id),
    exact: Object.fromEntries(included.map((m) => [m.id, toInput(expense.shares[m.id])])),
  };
}

/** Paise as the text a person would type: 45050 is "450.50". */
function toInput(cents: number) {
  return (cents / 100).toFixed(2).replace(/\.00$/, '');
}

function ExpenseForm({
  expense,
  group,
  groups,
  onPickGroup,
}: {
  expense?: Expense;
  group: Group;
  groups: Group[];
  onPickGroup: (id: string) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { addExpense, updateExpense, deleteExpense, saving } = useStore();
  const [saved] = useState(() => (expense ? savedSplit(expense, group) : null));
  // Chosen once, so saving again after a lost reply adds nothing twice.
  const [id] = useState(() => expense?.id ?? newId());
  const [description, setDescription] = useState(expense?.description ?? '');
  const [amount, setAmount] = useState(expense ? toInput(expense.amountCents) : '');
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? ME);
  const [date, setDate] = useState(() => expense?.date ?? toDay(new Date()));
  const [mode, setMode] = useState<Mode>(saved?.mode ?? 'equal');
  const [left, setLeft] = useState<string[]>(saved?.left ?? []);
  const [exact, setExact] = useState<Record<string, string>>(saved?.exact ?? {});
  const [percent, setPercent] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<'payer' | 'group' | null>(null);

  const total = parseAmount(amount);
  const included = group.members.filter((m) => !left.includes(m.id));
  const payer = group.members.find((m) => m.id === paidBy)!;

  // Entered values in hundredths (paise, or hundredths of a percent). Blank is 0.
  const typed = (values: Record<string, string>) =>
    included.map((m) => parseAmount(values[m.id] ?? '') ?? 0);
  const badEntry = (values: Record<string, string>) =>
    included.some((m) => {
      const text = (values[m.id] ?? '').trim();
      return text !== '' && !/^0*(\.0{0,2})?$/.test(text) && parseAmount(text) === null;
    });

  let parts: number[] | null = null;
  let summary = 'Enter an amount';
  if (included.length === 0) {
    summary = 'Pick at least one person';
  } else if (total !== null) {
    if (mode === 'equal') {
      parts = splitByWeight(
        total,
        included.map(() => 1)
      );
      summary = `${formatMoney(parts[0])} each · ${included.length} ${included.length === 1 ? 'person' : 'people'}`;
    } else if (mode === 'exact') {
      const values = typed(exact);
      const sum = values.reduce((a, b) => a + b, 0);
      summary = `${formatMoney(sum)} of ${formatMoney(total)} assigned`;
      if (sum === total && !badEntry(exact)) parts = values;
    } else {
      const values = typed(percent);
      const sum = values.reduce((a, b) => a + b, 0);
      summary = `${sum / 100}% of 100% assigned`;
      if (sum === 10000 && !badEntry(percent)) parts = splitByWeight(total, values);
    }
  }

  const valid = description.trim() !== '' && total !== null && parts !== null;

  const save = async () => {
    if (!valid) return;
    const shares: Record<string, number> = {};
    included.forEach((m, i) => {
      if (parts![i] > 0) shares[m.id] = parts![i];
    });
    const done = await (expense ? updateExpense : addExpense)({
      id,
      groupId: group.id,
      description: description.trim(),
      amountCents: total!,
      paidBy,
      shares,
      date,
    });
    if (done) goBack();
  };

  const askDelete = () =>
    confirm(
      `Delete “${expense!.description}”?`,
      'Balances are recalculated without it.',
      'Delete',
      async () => {
        if (await deleteExpense(expense!.id)) goBack();
      }
    );

  return (
    <Screen
      footer={
        <Button
          label={expense ? 'Save changes' : 'Save expense'}
          onPress={save}
          disabled={!valid || saving}
        />
      }
    >
      <Header
        title={expense ? 'Edit expense' : 'Add expense'}
        subtitle={`in ${group.name}`}
        icon="close"
      />

      {!expense && groups.length > 1 && (
        <Dropdown
          label="Group"
          value={group.name}
          open={open === 'group'}
          onToggle={() => setOpen(open === 'group' ? null : 'group')}
          options={groups.map((g) => [g.id, g.name])}
          selected={group.id}
          onSelect={(id) => {
            setOpen(null);
            onPickGroup(id);
          }}
        />
      )}

      <Field
        label="Description"
        placeholder="What was it for?"
        value={description}
        onChangeText={setDescription}
      />

      <View style={styles.block}>
        <Text style={styles.label}>Amount</Text>
        <View style={styles.amountBox}>
          <Text style={styles.rupee}>₹</Text>
          <TextInput
            style={styles.amount}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={colors.faint}
            accessibilityLabel="Amount"
          />
        </View>
        {amount !== '' && total === null && (
          <Text style={styles.error}>Enter an amount above 0, e.g. 450.50</Text>
        )}
      </View>

      <View style={styles.pair}>
        <View style={styles.half}>
          <Dropdown
            label="Paid by"
            value={payer.name}
            open={open === 'payer'}
            onToggle={() => setOpen(open === 'payer' ? null : 'payer')}
            options={group.members.map((m) => [m.id, m.name])}
            selected={paidBy}
            onSelect={(id) => {
              setPaidBy(id);
              setOpen(null);
            }}
          />
        </View>
        <View style={[styles.half, styles.block]}>
          <Text style={styles.label}>Date</Text>
          <View style={styles.select}>
            <Pressable
              onPress={() => setDate(shiftDay(date, -1))}
              accessibilityRole="button"
              accessibilityLabel="Previous day"
              hitSlop={10}
            >
              <Icon name="back" size={18} color={colors.muted} />
            </Pressable>
            <Text style={[styles.selectText, styles.centered]}>{shortDay(date)}</Text>
            <Pressable
              onPress={() => setDate(shiftDay(date, 1))}
              disabled={date >= toDay(new Date())}
              accessibilityRole="button"
              accessibilityLabel="Next day"
              hitSlop={10}
              style={date >= toDay(new Date()) && styles.faded}
            >
              <Icon name="next" size={18} color={colors.muted} />
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.splitTop}>
        <Heading>Split</Heading>
        <Text style={styles.summary}>{summary}</Text>
      </View>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          ['equal', 'Equally'],
          ['exact', 'Exact'],
          ['percent', 'Percent'],
        ]}
      />

      <Card>
        {group.members.map((member) => {
          const index = included.findIndex((m) => m.id === member.id);
          const on = index >= 0;
          const values = mode === 'exact' ? exact : percent;
          const setValues = mode === 'exact' ? setExact : setPercent;
          return (
            <View key={member.id} style={styles.member}>
              <Pressable
                onPress={() =>
                  setLeft(on ? [...left, member.id] : left.filter((id) => id !== member.id))
                }
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={member.name}
                style={styles.memberTap}
              >
                <View style={[styles.checkbox, on && styles.checked]}>
                  {on && <Icon name="check" size={14} color={colors.onAccent} width={3} />}
                </View>
                <Avatar group={group} id={member.id} name={member.name} size={32} />
                <Text style={styles.memberName} numberOfLines={1}>
                  {member.name}
                </Text>
              </Pressable>
              {!on ? (
                <Text style={[styles.share, { color: colors.faint }]}>—</Text>
              ) : mode === 'equal' ? (
                <Text style={styles.share}>{parts ? formatMoney(parts[index]) : '—'}</Text>
              ) : (
                <View style={styles.entry}>
                  {mode === 'exact' && <Text style={styles.unit}>₹</Text>}
                  <TextInput
                    style={styles.entryInput}
                    value={values[member.id] ?? ''}
                    onChangeText={(text) => setValues({ ...values, [member.id]: text })}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor={colors.faint}
                    accessibilityLabel={`${member.name} ${mode === 'exact' ? 'amount' : 'percent'}`}
                  />
                  {mode === 'percent' && <Text style={styles.unit}>%</Text>}
                </View>
              )}
            </View>
          );
        })}
      </Card>

      {expense && (
        <Button label="Delete expense" variant="danger" onPress={askDelete} disabled={saving} />
      )}
    </Screen>
  );
}

function Dropdown({
  label,
  value,
  open,
  onToggle,
  options,
  selected,
  onSelect,
}: {
  label: string;
  value: string;
  open: boolean;
  onToggle: () => void;
  options: [string, string][];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ expanded: open }}
        style={styles.select}
      >
        <Text style={styles.selectText} numberOfLines={1}>
          {value}
        </Text>
        <Icon name="down" size={16} color={colors.muted} width={2} />
      </Pressable>
      {open && (
        <View style={styles.menu}>
          {options.map(([id, name]) => (
            <Pressable
              key={id}
              onPress={() => onSelect(id)}
              accessibilityRole="menuitem"
              style={styles.option}
            >
              <Text style={styles.selectText} numberOfLines={1}>
                {name}
              </Text>
              {id === selected && <Icon name="check" size={16} color={colors.accent} width={2.4} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    block: { gap: 6 },
    label: { fontFamily: fonts.semi, fontSize: 13, color: colors.label },
    error: { fontFamily: fonts.regular, fontSize: 13, color: colors.negative },
    amountBox: {
      height: 64,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      backgroundColor: colors.card,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      gap: 6,
    },
    rupee: { fontFamily: fonts.displaySemi, fontSize: 30, color: colors.muted },
    amount: { flex: 1, minWidth: 0, fontFamily: fonts.display, fontSize: 30, color: colors.text },
    pair: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    half: { flex: 1 },
    select: {
      height: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      backgroundColor: colors.card,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    selectText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
    centered: { textAlign: 'center' },
    faded: { opacity: 0.3 },
    menu: {
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      backgroundColor: colors.card,
      paddingHorizontal: 12,
    },
    option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
    splitTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
    summary: {
      flexShrink: 1,
      textAlign: 'right',
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.muted,
    },
    member: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
    memberTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 5,
      borderWidth: 1.5,
      borderColor: colors.faint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: colors.accent, borderColor: colors.accent },
    memberName: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
    share: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
    entry: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      width: 104,
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 8,
    },
    entryInput: {
      flex: 1,
      minWidth: 0,
      textAlign: 'right',
      fontFamily: fonts.semi,
      fontSize: 15,
      color: colors.text,
    },
    unit: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  });

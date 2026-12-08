import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icons';
import { fonts, type Colors } from '@/components/theme';
import {
  Avatar,
  Button,
  Card,
  confirm,
  Field,
  goBack,
  GroupBadge,
  Header,
  Screen,
} from '@/components/ui';
import { ME, validateName, type Group, type GroupIcon } from '@/lib/ledger';
import { newId, useStore } from '@/lib/store';
import { useStyles, useTheme } from '@/components/appearance';

const ICONS: [GroupIcon, string][] = [
  ['trip', 'Trip'],
  ['home', 'Home'],
  ['food', 'Food'],
  ['other', 'Other'],
];

export default function GroupForm() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { groups, expenses, payments, saveGroup, deleteGroup, saving } = useStore();
  const [createdId] = useState(newId);
  const existing = groups.find((g) => g.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [icon, setIcon] = useState<GroupIcon>(existing?.icon ?? 'trip');
  const [members, setMembers] = useState(existing?.members ?? [{ id: ME, name: 'You' }]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  // People who appear in an expense or payment cannot be removed.
  const inUse = new Set<string>();
  for (const e of expenses) {
    if (e.groupId === id) [e.paidBy, ...Object.keys(e.shares)].forEach((m) => inUse.add(m));
  }
  for (const p of payments) {
    if (p.groupId === id) [p.from, p.to].forEach((m) => inUse.add(m));
  }

  /** The member list with the typed name added, or null if that name is invalid. */
  const withDraft = () => {
    if (!draft.trim()) return members;
    const problem = validateName(
      draft,
      members.map((m) => m.name)
    );
    setError(problem);
    if (problem) return null;
    const next = [...members, { id: newId(), name: draft.trim() }];
    setMembers(next);
    setDraft('');
    return next;
  };

  const save = async () => {
    const finalMembers = withDraft();
    if (!finalMembers) return;
    if (finalMembers.length < 2) {
      setError('Add at least one other person');
      return;
    }
    const group: Group = {
      id: existing?.id ?? createdId,
      name: name.trim(),
      icon,
      members: finalMembers,
    };
    if (!(await saveGroup(group))) return;
    if (existing) goBack();
    else router.replace({ pathname: '/group/[id]', params: { id: group.id } });
  };

  return (
    <Screen footer={<Button label="Save group" onPress={save} disabled={!name.trim() || saving} />}>
      <Header title={existing ? 'Edit group' : 'New group'} icon="close" />
      <Field label="Group name" placeholder="e.g. Goa Trip" value={name} onChangeText={setName} />

      <View style={styles.icons}>
        {ICONS.map(([value, label]) => (
          <Pressable
            key={value}
            onPress={() => setIcon(value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: icon === value }}
            style={[styles.iconChoice, icon === value && styles.iconChosen]}
          >
            <GroupBadge icon={value} />
            <Text style={styles.iconLabel}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Field
        label="Add a member"
        placeholder="Name, then press return"
        value={draft}
        onChangeText={(text) => {
          setDraft(text);
          setError(null);
        }}
        onSubmitEditing={withDraft}
        submitBehavior="submit"
        autoCorrect={false}
        error={error}
      />

      <Card>
        {members.map((member) => (
          <View key={member.id} style={styles.member}>
            <Avatar
              group={{ id: '', name: '', icon, members }}
              id={member.id}
              name={member.name}
              size={32}
            />
            <Text style={styles.memberName}>{member.name}</Text>
            {member.id !== ME && !inUse.has(member.id) && (
              <Pressable
                onPress={() => setMembers(members.filter((m) => m.id !== member.id))}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${member.name}`}
                hitSlop={12}
              >
                <Icon name="close" size={16} color={colors.muted} />
              </Pressable>
            )}
          </View>
        ))}
      </Card>

      {existing && (
        <Button
          label="Delete group"
          variant="danger"
          onPress={() =>
            confirm(
              `Delete ${existing.name}?`,
              'Its expenses and payments are deleted too.',
              'Delete',
              async () => {
                if (await deleteGroup(existing.id)) router.dismissTo('/');
              }
            )
          }
        />
      )}
    </Screen>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    icons: { flexDirection: 'row', gap: 10 },
    iconChoice: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: 'transparent',
      backgroundColor: colors.card,
    },
    iconChosen: { borderColor: colors.accent },
    iconLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.text },
    member: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    memberName: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  });

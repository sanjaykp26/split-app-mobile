import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, type Colors } from '@/components/theme';
import {
  Avatar,
  Button,
  Card,
  confirm,
  Empty,
  Field,
  Heading,
  PageTitle,
  Screen,
  Segmented,
} from '@/components/ui';
import { AVATARS } from '@/lib/avatars';
import { initials } from '@/lib/format';
import { ME } from '@/lib/ledger';
import { useStore } from '@/lib/store';
import { useAppearance, useStyles } from '@/components/appearance';

export default function Account() {
  const styles = useStyles(makeStyles);
  const { myName, myAvatar, email, saving, setMyName, setMyAvatar, clearAll, signOut } =
    useStore();
  const { setting, setSetting } = useAppearance();
  const [name, setName] = useState(myName);
  const changed = name.trim() !== myName;

  return (
    <Screen>
      <PageTitle>Account</PageTitle>
      <View style={styles.profile}>
        <Avatar id={ME} name="You" size={88} />
        <Empty>Signed in as {email}</Empty>
      </View>

      <Heading>Profile icon</Heading>
      <Card style={styles.grid}>
        {['', ...AVATARS].map((option) => {
          const selected = option === myAvatar;
          return (
            <Pressable
              key={option || 'initials'}
              onPress={() => setMyAvatar(option)}
              disabled={saving || selected}
              accessibilityRole="button"
              accessibilityLabel={option ? `Profile icon ${option}` : 'Use my initials'}
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.selected]}
            >
              <Text style={option ? styles.emoji : styles.initials}>
                {option || initials(myName || 'You')}
              </Text>
            </Pressable>
          );
        })}
      </Card>

      <Heading>Appearance</Heading>
      <Segmented
        value={setting}
        onChange={setSetting}
        options={[
          ['system', 'System'],
          ['light', 'Light'],
          ['dark', 'Dark'],
        ]}
      />

      <Field
        label="Your name"
        placeholder="Name"
        value={name}
        onChangeText={setName}
        maxLength={30}
        autoCorrect={false}
      />
      <Button
        label="Save name"
        disabled={!changed || saving}
        onPress={() => setMyName(name.trim())}
      />
      <Button label="Sign out" variant="outline" onPress={signOut} />
      <Button
        label="Clear all data"
        variant="danger"
        disabled={saving}
        onPress={() =>
          confirm(
            'Clear all data?',
            'This deletes all groups, expenses and payments from your account.',
            'Clear',
            clearAll
          )
        }
      />
    </Screen>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    profile: { alignItems: 'center', gap: 10 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
    option: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 2,
      borderColor: 'transparent',
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selected: { borderColor: colors.accent },
    emoji: { fontSize: 24 },
    initials: { fontFamily: fonts.bold, fontSize: 15, color: colors.accentDark },
  });

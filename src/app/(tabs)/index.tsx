import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityList, GroupRow } from '@/components/rows';
import { fonts, type Colors } from '@/components/theme';
import { Avatar, Button, Card, Empty, Heading, PageTitle, Screen } from '@/components/ui';
import { formatMoney, getBalances, ME } from '@/lib/ledger';
import { useStore } from '@/lib/store';
import { useStyles, useTheme } from '@/components/appearance';

export default function Home() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { myName, groups, expenses, payments } = useStore();

  let owed = 0;
  let owe = 0;
  for (const group of groups) {
    const mine = getBalances(group, expenses, payments).get(ME) ?? 0;
    if (mine > 0) owed += mine;
    else owe -= mine;
  }
  const net = owed - owe;

  return (
    <Screen>
      <View style={styles.top}>
        <View style={styles.greeting}>
          <Text style={styles.hello}>{myName ? `Hi, ${myName}` : 'Hi there'}</Text>
          <PageTitle>Your balances</PageTitle>
        </View>
        <Pressable
          onPress={() => router.push('/account')}
          accessibilityRole="button"
          accessibilityLabel="Account"
        >
          <Avatar id={ME} name="You" size={44} />
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View>
          <Text style={styles.heroLabel}>
            {net > 0 ? 'Overall, you are owed' : net < 0 ? 'Overall, you owe' : 'Overall'}
          </Text>
          <Text style={styles.heroAmount}>{formatMoney(Math.abs(net))}</Text>
        </View>
        <View style={styles.tiles}>
          <Tile label="You're owed" value={formatMoney(owed)} color={colors.onInkPositive} />
          <Tile label="You owe" value={formatMoney(owe)} color={colors.onInkNegative} />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionTop}>
          <Heading>Groups</Heading>
          {groups.length > 0 && (
            <Pressable onPress={() => router.push('/groups')} accessibilityRole="link" hitSlop={12}>
              <Text style={styles.link}>See all</Text>
            </Pressable>
          )}
        </View>
        {groups.length === 0 ? (
          <Card>
            <Empty>Create a group for a trip, your flat or anything you share costs on.</Empty>
            <Button label="Create a group" onPress={() => router.push('/group-form')} />
          </Card>
        ) : (
          groups.slice(0, 3).map((group) => <GroupRow key={group.id} group={group} />)
        )}
      </View>

      <View style={styles.section}>
        <Heading>Recent activity</Heading>
        <ActivityList limit={4} />
      </View>
    </Screen>
  );
}

function Tile({ label, value, color }: { label: string; value: string; color: string }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={[styles.tileValue, { color }]}>{value}</Text>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    greeting: { flex: 1, gap: 2 },
    hello: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
    hero: { backgroundColor: colors.ink, borderRadius: 24, padding: 20, gap: 16 },
    heroLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.onInk },
    heroAmount: { fontFamily: fonts.display, fontSize: 38, letterSpacing: -1, color: '#FFFFFF' },
    tiles: { flexDirection: 'row', gap: 10 },
    tile: {
      flex: 1,
      backgroundColor: colors.inkSoft,
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 12,
      gap: 2,
    },
    tileLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.onInk },
    tileValue: { fontFamily: fonts.semi, fontSize: 16 },
    section: { gap: 10 },
    sectionTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    link: { fontFamily: fonts.semi, fontSize: 14, color: colors.accent },
  });

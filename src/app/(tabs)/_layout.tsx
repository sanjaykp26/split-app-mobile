import { router, Tabs } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/icons';
import { fonts, type Colors } from '@/components/theme';
import { useStyles, useTheme } from '@/components/appearance';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: unknown }) => (
    <Icon name={icon} size={22} color={color as string} />
  ),
});

export default function TabLayout() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 11 },
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: 8,
          backgroundColor: colors.card,
          borderTopColor: colors.cardBorder,
          overflow: 'visible',
        },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home')} />
      <Tabs.Screen name="groups" options={tab('Groups', 'groups')} />
      <Tabs.Screen
        name="add"
        options={{
          title: 'Add expense',
          tabBarButton: () => (
            <View style={styles.slot}>
              <Pressable
                onPress={() => router.push('/add-expense')}
                accessibilityRole="button"
                accessibilityLabel="Add expense"
                style={styles.fab}
              >
                <Icon name="plus" size={26} color={colors.onAccent} width={2.4} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen name="activity" options={tab('Activity', 'activity')} />
      <Tabs.Screen name="account" options={tab('Account', 'account')} />
    </Tabs>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    slot: { flex: 1, alignItems: 'center' },
    fab: {
      width: 56,
      height: 56,
      marginTop: -24,
      borderRadius: 28,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0px 8px 20px rgba(14, 124, 102, 0.35)',
    },
  });

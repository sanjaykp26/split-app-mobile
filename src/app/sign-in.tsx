import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, type Colors } from '@/components/theme';
import { Button, Empty, Field, PageTitle, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useStyles, useTheme } from '@/components/appearance';

export default function SignIn() {
  const { dark } = useTheme();
  const styles = useStyles(makeStyles);
  const { signIn, register } = useStore();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const valid =
    email.trim() !== '' && (creating ? password.length >= 8 && name.trim() !== '' : !!password);

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (creating) await register(name, email, password);
      else await signIn(email, password);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.intro}>
        <Image
          source={dark ? require('../../assets/logo-dark.png') : require('../../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Duesly"
        />
        <PageTitle>{creating ? 'Create your account' : 'Welcome back'}</PageTitle>
        <Empty>Split expenses with friends, and keep them on all your devices.</Empty>
      </View>

      {creating && (
        <Field label="Your name" value={name} onChangeText={setName} maxLength={30} />
      )}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <Field
        label="Password"
        placeholder={creating ? 'At least 8 characters' : undefined}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={creating ? 'new-password' : 'current-password'}
        onSubmitEditing={submit}
        error={error}
      />

      <Button
        label={busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}
        onPress={submit}
        disabled={!valid || busy}
      />
      <Pressable
        onPress={() => {
          setCreating(!creating);
          setError(null);
        }}
        accessibilityRole="button"
        style={styles.switch}
      >
        <Text style={styles.link}>
          {creating ? 'I already have an account' : 'Create a new account'}
        </Text>
      </Pressable>
    </Screen>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    intro: { gap: 6, paddingTop: 24 },
    logo: { width: 150, height: 139, alignSelf: 'center', marginBottom: 12 },
    switch: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    link: { fontFamily: fonts.semi, fontSize: 14, color: colors.accent },
  });

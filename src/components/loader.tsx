import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet, View } from 'react-native';
import { type Colors } from './theme';
import { useStyles, useTheme } from './appearance';

/** Full-screen Duesly logo, gently pulsing, shown while the app gets ready. */
export function Loader() {
  const { colors, dark } = useTheme();
  const styles = useStyles(makeStyles);
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: 700,
        useNativeDriver: Platform.OS !== 'web',
      });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });

  return (
    <View style={styles.screen} accessibilityRole="progressbar" accessibilityLabel="Loading Duesly">
      <Animated.Image
        source={dark ? require('../../assets/logo-dark.png') : require('../../assets/logo.png')}
        style={[styles.logo, { transform: [{ scale }] }]}
        resizeMode="contain"
      />
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 32,
      backgroundColor: colors.bg,
    },
    logo: { width: 180, height: 167 },
  });

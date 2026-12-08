// Colours and type from the "Halves" design, in a light and a dark version.
import type { Category } from '@/lib/category';

const lightColors = {
  bg: '#F6F7F5',
  card: '#FFFFFF',
  cardBorder: '#E8ECE9',
  inputBorder: '#D5DBD7',
  buttonBorder: '#E1E5E2',
  segment: '#ECEFEC',
  segmentOn: '#FFFFFF',
  text: '#14181A',
  label: '#3A4446',
  muted: '#5B6466',
  faint: '#8A9294',
  accent: '#0E7C66',
  /** Text and icons on top of the accent colour. */
  onAccent: '#FFFFFF',
  accentDark: '#0B5C4C',
  accentSoft: '#E4F3EE',
  ink: '#0F2A24',
  inkSoft: '#1C3C35',
  onInk: '#B7CEC7',
  onInkPositive: '#7FE0C3',
  onInkNegative: '#FFB48A',
  negative: '#C2410C',
};

export type Colors = typeof lightColors;

const darkColors: Colors = {
  bg: '#0F1412',
  card: '#1A211F',
  cardBorder: '#2A3431',
  inputBorder: '#39453F',
  buttonBorder: '#323D39',
  segment: '#1A211F',
  segmentOn: '#2E3A36',
  text: '#EEF2F0',
  label: '#C5CFCB',
  muted: '#9DA9A5',
  faint: '#74807C',
  accent: '#35BC9C',
  onAccent: '#06231C',
  accentDark: '#7FE0C3',
  accentSoft: '#16322B',
  ink: '#1C443A',
  inkSoft: '#27554A',
  onInk: '#B7CEC7',
  onInkPositive: '#7FE0C3',
  onInkNegative: '#FFB48A',
  negative: '#FF8A5C',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  displaySemi: 'SpaceGrotesk_600SemiBold',
  display: 'SpaceGrotesk_700Bold',
};

type Tone = { bg: string; fg: string };
type Hue = 'orange' | 'blue' | 'purple' | 'pink' | 'green' | 'grey';

const lightHues: Record<Hue, Tone> = {
  orange: { bg: '#FDE7D6', fg: '#B4430C' },
  blue: { bg: '#DDE8F7', fg: '#2B5FA8' },
  purple: { bg: '#ECE6F7', fg: '#5B3FA0' },
  pink: { bg: '#F3D9E4', fg: '#8A2453' },
  green: { bg: '#D7EDE6', fg: '#0B5C4C' },
  grey: { bg: '#E3E8E5', fg: '#3A4446' },
};

const darkHues: Record<Hue, Tone> = {
  orange: { bg: '#3D2415', fg: '#FFAE7D' },
  blue: { bg: '#1B2C45', fg: '#92BBF5' },
  purple: { bg: '#2C2344', fg: '#C0A9F5' },
  pink: { bg: '#401E2E', fg: '#F2A0C1' },
  green: { bg: '#163A31', fg: '#7FE0C3' },
  grey: { bg: '#29322F', fg: '#C5CFCB' },
};

function makeTheme(dark: boolean) {
  const { orange, blue, purple, pink, green, grey } = dark ? darkHues : lightHues;
  const categoryTones: Record<Category, Tone> = {
    coffee: orange,
    drinks: pink,
    food: orange,
    groceries: green,
    flight: blue,
    fuel: grey,
    ride: blue,
    car: blue,
    transit: blue,
    stay: purple,
    internet: purple,
    utilities: orange,
    movie: pink,
    health: pink,
    gift: pink,
    shopping: purple,
    ticket: green,
    other: grey,
  };
  return {
    dark,
    colors: dark ? darkColors : lightColors,
    avatarTones: [pink, grey, blue, orange, purple],
    myTone: green,
    groupTones: { trip: orange, home: blue, food: purple, other: grey },
    categoryTones,
  };
}

export type Theme = ReturnType<typeof makeTheme>;
export const lightTheme = makeTheme(false);
export const darkTheme = makeTheme(true);

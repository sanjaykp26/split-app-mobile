import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Line icons drawn as in the design, on a 24x24 grid.
const PATHS = {
  back: ['M15 18l-6-6 6-6'],
  next: ['M9 18l6-6-6-6'],
  down: ['M6 9l6 6 6-6'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5'],
  groups: [
    'M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6',
    'M16 4.5a3.5 3.5 0 0 1 0 7',
    'M18 14c2 .6 3.5 2.6 3.5 6',
  ],
  activity: ['M3 12h4l3-8 4 16 3-8h4'],
  account: ['M4 21c0-4 3.6-7 8-7s8 3 8 7'],
  trip: ['M2 20h20', 'M5 20c0-6 3-11 9-13', 'M14 7c-2-2-6-2-8 0', 'M14 7c1-3 4-4 7-3'],
  house: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M10 21v-6h4v6'],
  bowl: ['M4 11h16', 'M5 11a7 7 0 0 0 14 0', 'M9 4c0 2 2 2 2 4', 'M13 4c0 2 2 2 2 4'],
  cutlery: ['M4 3v8a3 3 0 0 0 6 0V3', 'M7 3v18', 'M17 3c-2 2-2 6 0 8v10'],
  ride: ['M6 17l4-8h5l3 8', 'M9 6h3'],
  receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6', 'M9 12h6'],
  swap: ['M4 7h11l-3-3', 'M20 17H9l3 3'],
  calendar: ['M3 10h18', 'M8 3v4', 'M16 3v4'],
  dots: [],
};

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 20,
  color,
  width = 1.8,
}: {
  name: IconName;
  size?: number;
  color: string;
  width?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name].map((d) => (
        <Path key={d} d={d} />
      ))}
      {name === 'groups' && <Circle cx={9} cy={8} r={3.5} />}
      {name === 'account' && <Circle cx={12} cy={8} r={4} />}
      {name === 'ride' && (
        <>
          <Circle cx={6} cy={17} r={3} />
          <Circle cx={18} cy={17} r={3} />
        </>
      )}
      {name === 'calendar' && <Rect x={3} y={5} width={18} height={16} rx={2} />}
      {name === 'dots' && [5, 12, 19].map((x) => <Circle key={x} cx={x} cy={12} r={1.2} />)}
    </Svg>
  );
}

/** Picks a row icon from the words in an expense description. */
export function expenseIcon(description: string): IconName {
  const text = description.toLowerCase();
  if (/\b(dinner|lunch|breakfast|food|cafe|coffee|restaurant|pizza|snacks?)\b/.test(text)) {
    return 'cutlery';
  }
  if (/\b(uber|ola|cab|taxi|auto|scooter|bike|fuel|petrol|train|bus|flight)\b/.test(text)) {
    return 'ride';
  }
  if (/\b(rent|villa|hotel|room|stay|hostel|airbnb)\b/.test(text)) return 'house';
  return 'receipt';
}

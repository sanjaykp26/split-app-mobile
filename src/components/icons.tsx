import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Category } from '@/lib/category';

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
  coffee: ['M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z', 'M16 11h2a2.5 2.5 0 0 1 0 5h-2', 'M8 3v3', 'M12 3v3'],
  drink: ['M5 4h14l-7 8z', 'M12 12v8', 'M8 20h8'],
  cart: ['M3 4h2l2.5 11h10L20 7H6'],
  plane: ['M10.5 13.5 3 11l1.5-2 7 .5L16 5c1.5-1.5 4-1 3 1.5L15 12l.5 7-2 1.5-2.5-7L8 17v3l-2-1-1-3-2-1h3z'],
  fuel: ['M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16', 'M3 21h12', 'M4 10h10', 'M14 12h2a2 2 0 0 1 2 2v2a1.5 1.5 0 0 0 3 0V8l-3-3'],
  car: ['M3 17v-5l2.5-6h13L21 12v5z', 'M3 12h18', 'M6 17v2.5', 'M18 17v2.5'],
  train: ['M8 16l-2 5', 'M16 16l2 5', 'M5 10h14', 'M9 13h.01', 'M15 13h.01'],
  wifi: ['M2.5 9a14 14 0 0 1 19 0', 'M6 13a9 9 0 0 1 12 0', 'M9.5 16.5a4 4 0 0 1 5 0', 'M12 20h.01'],
  bolt: ['M13 2 4 14h7l-1 8 9-12h-7z'],
  film: ['M3 9h18', 'M8 4v5', 'M16 4v5', 'M10 12.5l5 2.5-5 2.5z'],
  health: ['M12 20S3 14.5 3 8.8A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.3C21 14.5 12 20 12 20z'],
  gift: ['M4 11v10h16V11', 'M3 7h18v4H3z', 'M12 7v14', 'M12 7C8 7 7 3 9.5 3S12 7 12 7s0-4 2.5-4S16 7 12 7'],
  bag: ['M5 8h14l1 13H4z', 'M9 10V6a3 3 0 0 1 6 0v4'],
  ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', 'M14 7v2', 'M14 11v2', 'M14 15v2'],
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
      {name === 'film' && <Rect x={3} y={4} width={18} height={16} rx={2} />}
      {name === 'train' && <Rect x={5} y={3} width={14} height={13} rx={3} />}
      {name === 'cart' && [9, 17].map((x) => <Circle key={x} cx={x} cy={19.5} r={1.5} />)}
      {name === 'dots' && [5, 12, 19].map((x) => <Circle key={x} cx={x} cy={12} r={1.2} />)}
    </Svg>
  );
}

export const CATEGORY_ICON: Record<Category, IconName> = {
  coffee: 'coffee',
  drinks: 'drink',
  food: 'cutlery',
  groceries: 'cart',
  flight: 'plane',
  fuel: 'fuel',
  ride: 'ride',
  car: 'car',
  transit: 'train',
  stay: 'house',
  internet: 'wifi',
  utilities: 'bolt',
  movie: 'film',
  health: 'health',
  gift: 'gift',
  shopping: 'bag',
  ticket: 'ticket',
  other: 'receipt',
};

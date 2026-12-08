// Guesses what an expense was for from the words in its description.

// Checked in order, so the more specific kinds come first ("Uber Eats" is food).
const WORDS = [
  ['coffee', 'coffee|tea|chai|cafe|starbucks'],
  ['drinks', 'drinks?|beers?|wine|bar|pub|liquor|alcohol|juice|cocktails?'],
  [
    'food',
    'dinner|lunch|breakfast|brunch|food|meals?|restaurant|pizza|burger|biryani|dosa|snacks?|cake|ice ?cream|swiggy|zomato|uber ?eats',
  ],
  ['groceries', 'grocery|groceries|vegetables?|veggies|fruits?|milk|supermarket|bigbasket|blinkit|zepto|instamart'],
  ['flight', 'flights?|airfare|airline|airport'],
  ['fuel', 'fuel|petrol|diesel'],
  ['ride', 'scooter|scooty|bike|cycle'],
  ['car', 'uber|ola|rapido|cab|taxi|auto|rickshaw|car|parking|toll'],
  ['transit', 'train|bus|metro|ferry'],
  ['stay', 'rent|villa|hotel|room|stay|hostel|airbnb|resort|maintenance|maid|cook'],
  ['internet', 'wi-?fi|internet|broadband|recharge|phone|mobile|jio|airtel'],
  ['utilities', 'electricity|power|water|gas|cylinder|bills?'],
  ['movie', 'movies?|cinema|film|netflix|prime|hotstar|spotify'],
  ['health', 'doctor|medicines?|medical|pharmacy|hospital|clinic|gym'],
  ['gift', 'gifts?|presents?|birthday|party'],
  ['shopping', 'shopping|clothes|shoes|amazon|flipkart|myntra'],
  ['ticket', 'tickets?|entry|museum|concert|match|show'],
] as const;

export type Category = (typeof WORDS)[number][0] | 'other';

const PATTERNS = WORDS.map(([category, words]) => [category, new RegExp(`\\b(${words})\\b`, 'i')] as const);

export function expenseCategory(description: string): Category {
  return PATTERNS.find(([, pattern]) => pattern.test(description))?.[0] ?? 'other';
}

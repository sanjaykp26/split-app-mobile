// Splitting and settle-up logic, as pure functions. Money is held in integer
// paise, so balances add up exactly and settle to zero.

/** The member id of the person using the app. Every group contains it. */
export const ME = 'you';

export type GroupIcon = 'trip' | 'home' | 'food' | 'other';
export type Member = { id: string; name: string };
export type Group = { id: string; name: string; icon: GroupIcon; members: Member[] };

export type Expense = {
  id: string;
  groupId: string;
  description: string;
  amountCents: number;
  paidBy: string;
  /** What each person's part of the cost is. Adds up to amountCents. */
  shares: Record<string, number>;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  createdAt: number;
};

export type PaymentMethod = 'upi' | 'cash' | 'bank';

export type Payment = {
  id: string;
  groupId: string;
  from: string;
  to: string;
  amountCents: number;
  method: PaymentMethod;
  note: string;
  createdAt: number;
};

export type Transfer = { from: string; to: string; amountCents: number };

/** Returns an error message, or null if the name can be added. */
export function validateName(name: string, taken: string[]): string | null {
  const wanted = name.trim().toLowerCase();
  if (!wanted) return 'Enter a name';
  if (wanted.length > 30) return 'Keep it under 30 characters';
  if (wanted === ME) return 'You are already in the group';
  if (taken.some((other) => other.toLowerCase() === wanted)) return 'That name is already added';
  return null;
}

/** Parses "12", "12.5" or "1,200.50" to paise. Returns null if invalid or not positive. */
export function parseAmount(text: string): number | null {
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(text.trim().replace(/,/g, ''));
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return cents > 0 && Number.isSafeInteger(cents) ? cents : null;
}

/** Indian digit grouping (1,23,456.50). Whole amounts have no decimals. */
export function formatMoney(cents: number): string {
  const [whole, fraction] = (Math.abs(cents) / 100).toFixed(2).split('.');
  const head = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  const grouped = head ? `${head},${whole.slice(-3)}` : whole;
  return `${cents < 0 ? '-' : ''}₹${grouped}${fraction === '00' ? '' : `.${fraction}`}`;
}

/**
 * Divides a total in proportion to the weights. Leftover paise go to the largest
 * remainders, so the parts always add up to the total.
 */
export function splitByWeight(totalCents: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (totalCents * w) / sum);
  const parts = exact.map(Math.floor);
  let left = totalCents - parts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((value, i) => ({ i, rest: value - parts[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    parts[i] += 1;
    left -= 1;
  }
  return parts;
}

/** Net position per member: positive is owed money, negative owes it. */
export function getBalances(
  group: Group,
  expenses: Expense[],
  payments: Payment[]
): Map<string, number> {
  const balances = new Map(group.members.map((m) => [m.id, 0]));
  const add = (id: string, cents: number) => balances.set(id, (balances.get(id) ?? 0) + cents);

  for (const expense of expenses) {
    if (expense.groupId !== group.id) continue;
    add(expense.paidBy, expense.amountCents);
    for (const [id, cents] of Object.entries(expense.shares)) add(id, -cents);
  }
  for (const payment of payments) {
    if (payment.groupId !== group.id) continue;
    add(payment.from, payment.amountCents);
    add(payment.to, -payment.amountCents);
  }
  return balances;
}

/** Greedy debt simplification: the largest debtor pays the largest creditor. */
export function simplifyDebts(balances: Map<string, number>): Transfer[] {
  const left = new Map(balances);
  const result: Transfer[] = [];
  while (true) {
    let debtor: [string, number] | null = null;
    let creditor: [string, number] | null = null;
    for (const entry of left) {
      if (entry[1] < 0 && (debtor === null || entry[1] < debtor[1])) debtor = entry;
      if (entry[1] > 0 && (creditor === null || entry[1] > creditor[1])) creditor = entry;
    }
    if (debtor === null || creditor === null) return result;

    const amountCents = Math.min(-debtor[1], creditor[1]);
    left.set(debtor[0], debtor[1] + amountCents);
    left.set(creditor[0], creditor[1] - amountCents);
    result.push({ from: debtor[0], to: creditor[0], amountCents });
  }
}

/** What an expense did to your balance: positive you lent, negative you borrowed. */
export function myEffect(expense: Expense): number {
  const paid = expense.paidBy === ME ? expense.amountCents : 0;
  return paid - (expense.shares[ME] ?? 0);
}

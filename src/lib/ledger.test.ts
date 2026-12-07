import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatMoney,
  getBalances,
  myEffect,
  parseAmount,
  simplifyDebts,
  splitByWeight,
  validateName,
  type Expense,
  type Group,
  type Payment,
} from './ledger.ts';

const group: Group = {
  id: 'g',
  name: 'Trip',
  icon: 'trip',
  members: ['you', 'b', 'c'].map((id) => ({ id, name: id })),
};

const expense = (
  amountCents: number,
  paidBy: string,
  shares: Record<string, number>
): Expense => ({
  id: `${paidBy}-${amountCents}`,
  groupId: 'g',
  description: 'x',
  amountCents,
  paidBy,
  shares,
  date: '2026-12-07',
  createdAt: 0,
});

const payment = (from: string, to: string, amountCents: number): Payment => ({
  id: 'p',
  groupId: 'g',
  from,
  to,
  amountCents,
  method: 'upi',
  note: '',
  createdAt: 0,
});

test('validateName rejects blanks, duplicates and "you"', () => {
  assert.equal(validateName('Priya Menon', []), null);
  assert.equal(validateName('  ', []), 'Enter a name');
  assert.equal(validateName('You', []), 'You are already in the group');
  assert.equal(validateName('SAM', ['Sam']), 'That name is already added');
  assert.ok(validateName('a'.repeat(31), []));
});

test('parseAmount keeps decimals and rejects bad input', () => {
  assert.equal(parseAmount('12'), 1200);
  assert.equal(parseAmount('10.5'), 1050);
  assert.equal(parseAmount('2,400.00'), 240000);
  assert.equal(parseAmount('19.99'), 1999);
  for (const bad of ['', '0', '-5', 'abc', '1.234', '1e3', '9'.repeat(30)]) {
    assert.equal(parseAmount(bad), null, bad);
  }
});

test('formatMoney uses rupees with Indian grouping', () => {
  assert.equal(formatMoney(0), '₹0');
  assert.equal(formatMoney(5), '₹0.05');
  assert.equal(formatMoney(312000), '₹3,120');
  assert.equal(formatMoney(123456789), '₹12,34,567.89');
  assert.equal(formatMoney(-145000), '-₹1,450');
});

test('splitByWeight always adds up to the total', () => {
  assert.deepEqual(splitByWeight(1000, [1, 1, 1]), [334, 333, 333]);
  assert.deepEqual(splitByWeight(240000, [25, 35, 20, 20]), [60000, 84000, 48000, 48000]);
  assert.deepEqual(splitByWeight(1, [1, 1]), [1, 0]);
  assert.deepEqual(splitByWeight(100, []), []);
});

test('balances come from what was paid and what was owed', () => {
  const balances = getBalances(group, [expense(3000, 'you', { you: 1000, b: 1000, c: 1000 })], []);
  assert.deepEqual([...balances], [['you', 2000], ['b', -1000], ['c', -1000]]);
});

test('a payer left out of the split lends the whole amount', () => {
  const spent = expense(500, 'you', { b: 500 });
  assert.equal(myEffect(spent), 500);
  assert.deepEqual(simplifyDebts(getBalances(group, [spent], [])), [
    { from: 'b', to: 'you', amountCents: 500 },
  ]);
});

test('payments reduce debts, partly or fully', () => {
  const spent = [expense(2000, 'you', { you: 1000, b: 1000 })];
  assert.deepEqual(simplifyDebts(getBalances(group, spent, [payment('b', 'you', 400)])), [
    { from: 'b', to: 'you', amountCents: 600 },
  ]);
  assert.deepEqual(simplifyDebts(getBalances(group, spent, [payment('b', 'you', 1000)])), []);
});

test('a debt chain collapses to one transfer', () => {
  const balances = getBalances(
    group,
    [expense(1000, 'b', { you: 1000 }), expense(1000, 'c', { b: 1000 })],
    []
  );
  assert.deepEqual(simplifyDebts(balances), [{ from: 'you', to: 'c', amountCents: 1000 }]);
});

test('other groups do not affect the balance', () => {
  const other = { ...expense(1000, 'you', { b: 1000 }), groupId: 'other' };
  assert.deepEqual(simplifyDebts(getBalances(group, [other], [])), []);
});

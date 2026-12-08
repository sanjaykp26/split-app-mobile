import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expenseCategory } from './category.ts';

test('picks a category from the description', () => {
  const cases = {
    Dinner: 'food',
    'Uber Eats order': 'food',
    'Uber to airport': 'flight',
    'Ola cab': 'car',
    'Morning chai': 'coffee',
    'Water bill': 'utilities',
    'Movie tickets': 'movie',
    'Train tickets': 'transit',
    'House rent': 'stay',
    Groceries: 'groceries',
    // Only whole words count.
    Carpet: 'other',
    Steam: 'other',
  };
  for (const [description, category] of Object.entries(cases)) {
    assert.equal(expenseCategory(description), category, description);
  }
});

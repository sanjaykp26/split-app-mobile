import { Redirect } from 'expo-router';

// Only holds the place of the "+" button in the tab bar.
export default function Add() {
  return <Redirect href="/add-expense" />;
}

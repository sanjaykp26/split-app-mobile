// Keeps the sign-in token: in the system keychain on a phone. Browsers have no
// equivalent, so the web build uses local storage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'split-app.token';
const web = Platform.OS === 'web';

export const loadToken = () => (web ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY));

export const saveToken = (token: string) =>
  web ? AsyncStorage.setItem(KEY, token) : SecureStore.setItemAsync(KEY, token);

export const removeToken = () =>
  web ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY);

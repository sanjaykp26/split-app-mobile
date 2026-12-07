import { Alert, Platform } from 'react-native';

export function notify(title: string, message: string) {
  // React Native's Alert does nothing on the web.
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

import { useState } from 'react';
import { Button, confirm, Empty, Field, PageTitle, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function Account() {
  const { myName, email, saving, setMyName, clearAll, signOut } = useStore();
  const [name, setName] = useState(myName);
  const changed = name.trim() !== myName;

  return (
    <Screen>
      <PageTitle>Account</PageTitle>
      <Empty>Signed in as {email}</Empty>
      <Field
        label="Your name"
        placeholder="Name"
        value={name}
        onChangeText={setName}
        maxLength={30}
        autoCorrect={false}
      />
      <Button
        label="Save name"
        disabled={!changed || saving}
        onPress={() => setMyName(name.trim())}
      />
      <Button label="Sign out" variant="outline" onPress={signOut} />
      <Button
        label="Clear all data"
        variant="danger"
        disabled={saving}
        onPress={() =>
          confirm(
            'Clear all data?',
            'This deletes all groups, expenses and payments from your account.',
            'Clear',
            clearAll
          )
        }
      />
    </Screen>
  );
}

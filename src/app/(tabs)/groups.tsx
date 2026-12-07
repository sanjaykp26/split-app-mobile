import { router } from 'expo-router';
import { GroupRow } from '@/components/rows';
import { Button, Empty, PageTitle, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function Groups() {
  const { groups } = useStore();
  return (
    <Screen>
      <PageTitle>Groups</PageTitle>
      {groups.length === 0 && <Empty>No groups yet.</Empty>}
      {groups.map((group) => (
        <GroupRow key={group.id} group={group} />
      ))}
      <Button label="New group" onPress={() => router.push('/group-form')} />
    </Screen>
  );
}

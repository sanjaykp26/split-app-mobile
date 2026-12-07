import { ActivityList } from '@/components/rows';
import { PageTitle, Screen } from '@/components/ui';

export default function Activity() {
  return (
    <Screen>
      <PageTitle>Activity</PageTitle>
      <ActivityList />
    </Screen>
  );
}

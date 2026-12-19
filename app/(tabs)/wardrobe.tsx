import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function WardrobeScreen() {
  return (
    <Screen title="Гардероб" subtitle="Всичките ти дрехи">
      <EmptyState text="Гардеробът е празен. Добавянето на дрехи идва в Етап 1." />
    </Screen>
  );
}

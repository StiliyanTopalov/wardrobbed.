import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function TodayScreen() {
  return (
    <Screen title="Днес" subtitle="Времето, поводът и 3 предложения за аутфит">
      <EmptyState text="Тук ще са дневните предложения (Етап 4)." />
    </Screen>
  );
}

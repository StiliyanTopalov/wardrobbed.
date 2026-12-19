import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function OutfitsScreen() {
  return (
    <Screen title="Аутфити" subtitle="Запазени комбинации">
      <EmptyState text="Конструкторът на аутфити идва в Етап 2." />
    </Screen>
  );
}

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function InspoScreen() {
  return (
    <Screen title="Inspo" subtitle="Снимка от интернет → твоята версия">
      <EmptyState text="Анализът на inspo снимки идва в Етап 3." />
    </Screen>
  );
}

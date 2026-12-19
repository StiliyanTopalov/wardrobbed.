import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { signedUrl } from '@/lib/storage';
import { colors, radius } from '@/theme';

type Props = {
  /** Готов URL (напр. object URL или вече взет signed URL)… */
  uri?: string | null;
  /** …или път в bucket 'items', за който ще вземем signed URL. */
  path?: string | null;
  style?: StyleProp<ViewStyle>;
  padding?: number;
};

/** Дреха с прозрачен фон върху неутрална карта. */
export function ItemImage({ uri, path, style, padding = 8 }: Props) {
  const [fetched, setFetched] = useState<{ path: string; url: string } | null>(null);

  useEffect(() => {
    if (uri || !path) return;
    let alive = true;
    signedUrl('items', path)
      .then((url) => {
        if (alive && url) setFetched({ path, url });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [uri, path]);

  const resolved = uri ?? (fetched && fetched.path === path ? fetched.url : null);

  return (
    <View style={[styles.card, style]}>
      {resolved ? (
        <Image
          source={{ uri: resolved }}
          style={[StyleSheet.absoluteFill, { margin: padding }]}
          contentFit="contain"
          transition={150}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.itemCard, borderRadius: radius.lg, overflow: 'hidden' },
});

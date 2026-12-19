import * as ImagePicker from 'expo-image-picker';

/** Снимка с камерата или избор (множествен) от галерията → Blob-ове. */
export async function pickPhotos(source: 'camera' | 'library'): Promise<Blob[]> {
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          selectionLimit: 20,
          quality: 1,
        });
  if (result.canceled) return [];
  return Promise.all(result.assets.map(async (a) => a.file ?? (await (await fetch(a.uri)).blob())));
}

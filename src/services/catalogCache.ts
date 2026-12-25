import { File, Paths } from 'expo-file-system';

/** A file, not AsyncStorage: Android limits an AsyncStorage value to 2 MB. */
const file = () => new File(Paths.document, 'catalog.json');

export async function readCache(): Promise<string | null> {
  const f = file();
  return f.exists ? f.text() : null;
}

export async function writeCache(json: string): Promise<void> {
  file().write(json);
}

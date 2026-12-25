import * as SecureStore from 'expo-secure-store';

const KEY = 'cestu-feed-token';

/** The read token lives in the phone's keychain, never with the other settings. */
export const readToken = (): Promise<string | null> => SecureStore.getItemAsync(KEY);
export const saveToken = (token: string): Promise<void> =>
  token ? SecureStore.setItemAsync(KEY, token) : SecureStore.deleteItemAsync(KEY);

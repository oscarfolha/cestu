/** Browsers have no keychain: the token lasts until the page closes. */
let memory: string | null = null;
export const readToken = async (): Promise<string | null> => memory;
export const saveToken = async (token: string): Promise<void> => {
  memory = token || null;
};

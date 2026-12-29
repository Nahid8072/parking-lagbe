import AsyncStorage from '@react-native-async-storage/async-storage';

/** What someone is still filling in, kept on this device. `name` must contain the person's ID. */
const key = (name: string) => `parking-lagbe:draft:${name}`;

// Some private windows refuse storage. Then a reload loses the entries, nothing worse.
export const draft = {
  load: async <T>(name: string): Promise<T | null> => {
    try {
      return JSON.parse((await AsyncStorage.getItem(key(name))) ?? 'null');
    } catch {
      return null;
    }
  },
  save: (name: string, value: unknown) => AsyncStorage.setItem(key(name), JSON.stringify(value)).catch(() => {}),
  clear: (name: string) => AsyncStorage.removeItem(key(name)).catch(() => {}),
};

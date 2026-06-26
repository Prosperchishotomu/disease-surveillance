import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@surveillance_mobile_';

export const cacheService = {
  async set(key: string, value: any, ttlMinutes: number = 30) {
    try {
      const expiresAt = Date.now() + ttlMinutes * 60 * 1000;
      const data = {
        value,
        expiresAt,
      };
      await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(data));
    } catch (error) {
      console.error(`Cache set error for ${key}:`, error);
    }
  },

  async get(key: string) {
    try {
      const data = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
      if (!data) return null;

      const parsed = JSON.parse(data);
      if (parsed.expiresAt < Date.now()) {
        await AsyncStorage.removeItem(`${CACHE_PREFIX}${key}`);
        return null;
      }

      return parsed.value;
    } catch (error) {
      console.error(`Cache get error for ${key}:`, error);
      return null;
    }
  },

  async remove(key: string) {
    try {
      await AsyncStorage.removeItem(`${CACHE_PREFIX}${key}`);
    } catch (error) {
      console.error(`Cache remove error for ${key}:`, error);
    }
  },

  async clear() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error('Cache clear error:', error);
    }
  },
};

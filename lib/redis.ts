import { Redis } from '@upstash/redis';

export function getRedisClient(automaticDeserialization = false) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error('Redis configuration is incomplete.');
  }
  return new Redis({ url, token, automaticDeserialization });
}

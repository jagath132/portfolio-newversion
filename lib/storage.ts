import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import seed from '../data/portfolio.json' with { type: 'json' };
import { isPortfolio, isSnapshot } from '../src/data/schema.js';
import type { PortfolioData, PortfolioSnapshot } from '../src/types.js';
import { Ratelimit } from '@upstash/ratelimit';
import { getRedisClient } from './redis.js';

function hash(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function snapshot(data: PortfolioData): PortfolioSnapshot {
  return { data, revision: hash(JSON.stringify(data)) };
}

const initial = snapshot(seed);
const storageDir = () => resolve(process.env.PORTFOLIO_STATE_DIR || '.portfolio-state');
const key = (suffix: string) => (process.env.PORTFOLIO_STORAGE_PREFIX || 'portfolio') + ':' + suffix;

function hasRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (Boolean(url) !== Boolean(token)) throw new Error('Redis configuration is incomplete.');
  return Boolean(url && token);
}

async function redis<Value>(...command: (string | number)[]): Promise<Value> {
  const client = getRedisClient();
  switch (command[0]) {
    case 'GET':
      return await client.get(command[1] as string) as Value;
    case 'SET':
      return await client.set(command[1] as string, command[2]) as Value;
    case 'EVAL': {
      const script = String(command[1]);
      const keyCount = Number(command[2]);
      const keys = command.slice(3, 3 + keyCount).map(String);
      const args = command.slice(3 + keyCount).map(String);
      return await client.createScript<Value>(script).eval(keys, args);
    }
    default:
      throw new Error(`Unsupported Redis command: ${String(command[0])}`);
  }
}

async function readLocal(path: string): Promise<string | null> {
  try { return await readFile(path, 'utf8'); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

export async function readPortfolio(): Promise<PortfolioSnapshot> {
  const raw: unknown = hasRedis()
    ? await redis<string | null>('GET', key('published'))
    : process.env.VERCEL ? null : await readLocal(join(storageDir(), 'portfolio.json'));
  if (!raw) return initial;
  const data: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (isSnapshot(data)) return data;
  if (isPortfolio(data)) return snapshot(data);
  throw new Error('Stored portfolio data failed validation.');
}

const compareAndSet = [
  "local current = redis.call('GET', KEYS[1])",
  "local revision = current and cjson.decode(current).revision or ARGV[3]",
  "if revision ~= ARGV[1] then return 0 end",
  "redis.call('SET', KEYS[1], ARGV[2])",
  "return 1",
].join('\n');

let pendingWrite: Promise<unknown> = Promise.resolve();

export async function publishPortfolio(data: PortfolioData, expectedRevision: string) {
  const next = snapshot(data);
  if (hasRedis()) {
    const saved = await redis<number>('EVAL', compareAndSet, 1, key('published'),
      expectedRevision, JSON.stringify(next), initial.revision);
    return saved === 1 ? next : null;
  }
  if (process.env.VERCEL) throw new Error('Persistent storage is required for publishing.');

  const write = pendingWrite.then(async () => {
    const current = await readPortfolio();
    if (current.revision !== expectedRevision) return null;
    const directory = storageDir();
    await mkdir(directory, { recursive: true });
    const staged = join(directory, randomUUID() + '.tmp');
    try {
      await writeFile(staged, JSON.stringify(next), { flag: 'wx' });
      await rename(staged, join(directory, 'portfolio.json'));
    } finally {
      await rm(staged, { force: true });
    }
    return next;
  });
  pendingWrite = write.catch(() => {});
  return write;
}

const rateCounters = new Map<string, { count: number; expires: number }>();

export async function isRateLimited(scope: string, identity: string, maximum: number, seconds: number) {
  const identifier = key('limit:' + scope + ':' + hash(identity));
  if (hasRedis()) {
    const limiter = new Ratelimit({
      redis: getRedisClient(true),
      limiter: Ratelimit.slidingWindow(maximum, `${seconds} s`),
      prefix: key('ratelimit'),
    });
    const result = await limiter.limit(identifier);
    return !result.success;
  }
  const now = Date.now();
  if (rateCounters.size >= 1000) {
    for (const [entry, counter] of rateCounters) {
      if (counter.expires <= now || rateCounters.size >= 10_000) rateCounters.delete(entry);
    }
  }
  const current = rateCounters.get(identifier);
  const counter = current && current.expires > now ? current : { count: 0, expires: now + seconds * 1000 };
  counter.count += 1;
  rateCounters.set(identifier, counter);
  return counter.count > maximum;
}

export async function storeImage(bytes: Buffer) {
  const id = hash(bytes);
  const encoded = bytes.toString('base64');
  if (hasRedis()) {
    await redis('SET', key('image:' + id), encoded);
  } else {
    if (process.env.VERCEL) throw new Error('Persistent storage is required for image uploads.');
    const directory = join(storageDir(), 'images');
    await mkdir(directory, { recursive: true });
    const staged = join(directory, randomUUID() + '.tmp');
    try {
      await writeFile(staged, encoded, { flag: 'wx' });
      await rename(staged, join(directory, id));
    } finally {
      await rm(staged, { force: true });
    }
  }
  return '/api/image?id=' + id;
}

export async function getImage(id: string) {
  const encoded = hasRedis()
    ? await redis<string | null>('GET', key('image:' + id))
    : process.env.VERCEL ? null : await readLocal(join(storageDir(), 'images', id));
  return encoded ? Buffer.from(encoded, 'base64') : null;
}

import type { IncomingMessage, ServerResponse } from 'node:http';

export type Request = IncomingMessage & { body?: unknown };
export type Handler = (req: Request, res: ServerResponse) => Promise<void>;

export class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

export function endpoint(methods: string[], handler: Handler): Handler {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method ?? '')) {
        res.setHeader('Allow', methods.join(', '));
        throw new HttpError(405, 'Method not allowed.');
      }
      await handler(req, res);
    } catch (error) {
      if (error instanceof HttpError) {
        json(res, error.status, { error: error.message });
      } else {
        console.error('API request failed:', error instanceof Error ? error.message : 'Unknown error');
        json(res, 503, { error: 'The service is temporarily unavailable. Please try again.' });
      }
    }
  };
}

export async function body(req: Request, limit = 128_000): Promise<Record<string, unknown>> {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new HttpError(415, 'Send a JSON request.');
  }
  let data = req.body;
  try {
    if (data === undefined) {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        const buffer = Buffer.from(chunk);
        size += buffer.length;
        if (size > limit) {
          req.resume();
          throw new HttpError(413, 'The request is too large.');
        }
        chunks.push(buffer);
      }
      data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } else {
      if (typeof data === 'string' && Buffer.byteLength(data) > limit) throw new HttpError(413, 'The request is too large.');
      if (typeof data === 'string') data = JSON.parse(data);
      if (Buffer.byteLength(JSON.stringify(data)) > limit) throw new HttpError(413, 'The request is too large.');
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Send a valid JSON document.');
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new HttpError(400, 'Send a JSON object.');
  return data as Record<string, unknown>;
}

export function sameOrigin(req: Request) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'This request must come from the same site.');
  if (!origin) return;
  let matches = false;
  try { matches = new URL(origin).host === host; } catch { /* reject invalid origin */ }
  if (!matches) throw new HttpError(403, 'This request must come from the same site.');
}

export function clientAddress(req: Request) {
  const forwarded = process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : undefined;
  return (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress) || 'unknown';
}

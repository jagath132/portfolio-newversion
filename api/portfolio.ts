import { body, endpoint, HttpError, json, sameOrigin } from '../lib/http.js';
import { requireAdmin } from '../lib/session.js';
import { publishPortfolio, readPortfolio } from '../lib/storage.js';
import { isPortfolio, portfolioIssue } from '../src/data/schema.js';

export default endpoint(['GET', 'POST'], async (req, res) => {
  if (req.method === 'GET') {
    let snapshot;
    try {
      snapshot = await readPortfolio();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown Redis error';
      throw new HttpError(503, `Portfolio storage is unavailable: ${message}`);
    }
    const { data, revision } = snapshot;
    res.setHeader('ETag', '"' + revision + '"');
    res.setHeader('X-Portfolio-Revision', revision);
    json(res, 200, data);
    return;
  }
  sameOrigin(req);
  requireAdmin(req);
  const { data, revision } = await body(req, 350_000);
  if (typeof revision !== 'string' || !/^[\da-f]{64}$/.test(revision)) throw new HttpError(400, 'Reload the portfolio before publishing.');
  if (!isPortfolio(data)) throw new HttpError(422, portfolioIssue(data) || 'Invalid portfolio.');
  let saved;
  try {
    saved = await publishPortfolio(data, revision);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('Redis configuration is incomplete')) {
      throw new HttpError(503, 'Publishing is unavailable. Set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN on the admin server.');
    }
    if (message.includes('Persistent storage is required')) {
      throw new HttpError(503, 'Publishing is unavailable. Configure Upstash Redis on the admin project for Vercel deployments.');
    }
    if (message.includes('Redis request failed')) {
      throw new HttpError(503, 'Publishing is unavailable. Check the Upstash Redis URL and token on the admin server.');
    }
    throw error;
  }
  if (!saved) throw new HttpError(409, 'A newer version was published. Copy your changes before refreshing.');
  json(res, 200, saved);
});

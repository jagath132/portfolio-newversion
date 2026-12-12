import { body, endpoint, HttpError, json, sameOrigin } from '../lib/http';
import { requireAdmin } from '../lib/session';
import { publishPortfolio, readPortfolio } from '../lib/storage';
import { isPortfolio, portfolioIssue } from '../src/data/schema';

export default endpoint(['GET', 'POST'], async (req, res) => {
  if (req.method === 'GET') {
    const { data, revision } = await readPortfolio();
    res.setHeader('ETag', '"' + revision + '"');
    json(res, 200, data);
    return;
  }
  sameOrigin(req);
  requireAdmin(req);
  const { data, revision } = await body(req, 350_000);
  if (typeof revision !== 'string' || !/^[\da-f]{64}$/.test(revision)) throw new HttpError(400, 'Reload the portfolio before publishing.');
  if (!isPortfolio(data)) throw new HttpError(422, portfolioIssue(data) || 'Invalid portfolio.');
  const saved = await publishPortfolio(data, revision);
  if (!saved) throw new HttpError(409, 'A newer version was published. Copy your changes before refreshing.');
  json(res, 200, saved);
});

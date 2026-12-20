import { body, endpoint, HttpError, json, sameOrigin } from '../lib/http.js';
import { requireAdmin } from '../lib/session.js';
import { getImage, storeImage } from '../lib/storage.js';

export default endpoint(['GET', 'POST'], async (req, res) => {
  if (req.method === 'GET') {
    const id = new URL(req.url ?? '/', 'http://localhost').searchParams.get('id') ?? '';
    if (!/^[\da-f]{64}$/.test(id)) throw new HttpError(404, 'Image not found.');
    const image = await getImage(id);
    if (!image) throw new HttpError(404, 'Image not found.');
    res.writeHead(200, {
      'Content-Type': 'image/webp',
      'Content-Length': image.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(image);
    return;
  }

  sameOrigin(req);
  requireAdmin(req);
  const { image } = await body(req, 560_000);
  if (typeof image !== 'string' || !/^[a-z0-9+/]+={0,2}$/i.test(image)) throw new HttpError(422, 'Select a valid image.');
  const buffer = Buffer.from(image, 'base64');
  if (buffer.length < 16 || buffer.length > 415_000 || buffer.toString('ascii', 0, 4) !== 'RIFF'
    || buffer.readUInt32LE(4) !== buffer.length - 8 || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    throw new HttpError(422, 'Upload a WebP image smaller than 415 KB.');
  }
  json(res, 201, { url: await storeImage(buffer) });
});

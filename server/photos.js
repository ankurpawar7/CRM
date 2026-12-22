import { check, found, change, audit, id } from './core.js';
import { z } from 'zod';

export function serveProductPhoto(c, { publicOnly = false } = {}) {
  return async (req, res) => {
    if (!publicOnly) {
      check(['customer', 'admin'].includes(req.user.role), 'No access to product images.', 403);
    }
    const onlyActive = publicOnly || req.user.role === 'customer';
    const product = found(
      await c.products.findOne({
        _id: req.params.id,
        ...(onlyActive ? { active: true } : {}),
      }),
    );
    check(product.photo, 'No photo found.', 404);
    const photo = found(await c.photos.findOne({ _id: product._id, version: product.photo }));
    res.type(photo.mime).send(Buffer.from(photo.base64, 'base64'));
  };
}
export function photoRoutes(api, post, c) {
  api.get('/photos/:id', serveProductPhoto(c));
  post(
    '/products/:id/photo',
    'admin',
    z.object({ image: z.string().max(2900000) }),
    async ({ ref, body, user }) => {
      found(await c.products.findOne({ _id: ref }));
      if (!body.image) {
        await change(c.products, { _id: ref }, { photo: null });
        await c.photos.deleteOne({ _id: ref });
      } else {
        const [header, payload] = body.image.split(',');
        const mime = header.match(/^data:(image\/(?:jpeg|png|webp));base64$/)?.[1];
        check(mime && payload, 'Choose a JPEG, PNG or WebP file.');
        const bytes = Buffer.from(payload, 'base64');
        const prefix = bytes.subarray(0, 12).toString('hex');
        const match = {
          'image/jpeg': /^ffd8ff/,
          'image/png': /^89504e470d0a1a0a/,
          'image/webp': /^52494646.{8}57454250/,
        };
        check(
          bytes.length <= 2 * 1024 * 1024 && match[mime].test(prefix),
          'Use a valid JPEG, PNG or WebP up to 2 MB.',
        );
        const version = id('IMG');
        await c.photos.updateOne(
          { _id: ref },
          { $set: { base64: bytes.toString('base64'), mime, version } },
          { upsert: true },
        );
        await change(c.products, { _id: ref }, { photo: version });
      }
      await audit(c, user, 'Updated product photo', ref);
    },
  );
}

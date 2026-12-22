import { z } from 'zod';
import {
  txt,
  optional,
  money,
  row,
  check,
  found,
  change,
  audit,
  notify,
  gatewayOn,
} from './core.js';
import { pictures, methods } from '../shared.js';

export function confirmed(link, order) {
  return (
    link.id === order.linkId &&
    link.reference_id === order._id &&
    link.status === 'paid' &&
    link.currency === 'INR' &&
    link.amount === order.total * 100 &&
    link.amount_paid === order.total * 100
  );
}
// Each reservation and stock delta are written together. Restart cleanup is idempotent.
async function release(c, order, undo) {
  const field = 'reservations.' + order._id;
  for (const it of order.items) {
    await c.products.updateOne(
      { _id: it.productId, [field]: it.qty },
      { $unset: { [field]: '' }, ...(undo ? { $inc: { stock: it.qty } } : {}) },
    );
  }
}
async function unwind(c, order) {
  await release(c, order, true);
  await c.orders.deleteOne({ _id: order._id, status: 'Reserving' });
}
async function restock(c, order) {
  for (const item of order.items) {
    const field = 'receipts.' + order._id;
    await c.products.updateOne(
      { _id: item.productId, [field]: { $exists: false } },
      { $inc: { stock: item.qty }, $set: { [field]: true } },
    );
  }
  await c.orders.updateOne({ _id: order._id }, { $set: { restock: false } });
  await c.products.updateMany({}, { $unset: { ['receipts.' + order._id]: '' } });
}
export async function recoverOrders(c) {
  for await (const order of c.orders.find({
    $or: [{ status: 'Reserving' }, { restock: true }, { cleanup: true }],
  })) {
    if (order.status === 'Reserving') await unwind(c, order);
    else {
      if (order.restock) await restock(c, order);
      if (order.cleanup) {
        await release(c, order, false);
        await c.orders.updateOne({ _id: order._id }, { $unset: { cleanup: '' } });
      }
    }
  }
  for await (const po of c.purchases.find({ status: 'Receiving' })) await receive(c, po);
}
async function receive(c, po) {
  const field = 'receipts.' + po._id;
  await c.products.updateOne(
    { _id: po.productId, [field]: { $exists: false } },
    { $inc: { stock: po.qty }, $set: { [field]: true } },
  );
  await change(c.purchases, { _id: po._id, status: 'Receiving' }, { status: 'Received' });
  await c.products.updateOne({ _id: po.productId }, { $unset: { [field]: '' } });
}
const product = z.object({
  sku: txt(50).toUpperCase(),
  name: txt(100),
  category: txt(70),
  warehouse: txt(70),
  stock: money,
  price: money.min(1),
  mrp: money,
  picture: z.enum(pictures),
  description: txt(800),
});
const supplier = z.object({ name: txt(100), contact: txt(180), address: optional(300) });
export function storeRoutes(post, c) {
  const admin = 'admin',
    both = 'admin customer';
  async function saveProduct({ user, body, ref }) {
    check(body.price <= body.mrp, 'MRP must be at least the selling price.');
    const item = ref
      ? await change(c.products, { _id: ref }, body)
      : row('SKU', { ...body, active: true });
    if (!ref) await c.products.insertOne(item);
    await audit(c, user, ref ? 'Updated inventory' : 'Created product', item.sku);
  }
  post('/products', admin, product, saveProduct);
  post('/products/:id', admin, product, saveProduct);
  post(
    '/products/:id/access',
    admin,
    z.object({ active: z.boolean() }),
    async ({ user, ref, body }) => {
      await change(c.products, { _id: ref }, body);
      await audit(c, user, body.active ? 'Listed product' : 'Archived product', ref);
    },
  );
  post('/suppliers', admin, supplier, async ({ body, user }) => {
    const s = row('SUP', body);
    await c.suppliers.insertOne(s);
    await audit(c, user, 'Added supplier', s._id);
  });
  post('/suppliers/:id', admin, supplier, async ({ body, user, ref }) => {
    await change(c.suppliers, { _id: ref }, body);
    await audit(c, user, 'Updated supplier', ref);
  });
  post(
    '/purchases',
    admin,
    z.object({
      supplierId: txt(),
      productId: txt(),
      qty: money.min(1).max(100000),
      unitCost: money.min(1),
    }),
    async ({ body, user }) => {
      const vendor = found(await c.suppliers.findOne({ _id: body.supplierId }));
      const item = found(await c.products.findOne({ _id: body.productId }));
      const po = row('PO', {
        ...body,
        supplier: vendor.name,
        item: item.name,
        total: body.qty * body.unitCost,
        status: 'Ordered',
      });
      await c.purchases.insertOne(po);
      await audit(c, user, 'Created purchase order', po._id);
    },
  );
  post(
    '/purchases/:id',
    admin,
    z.object({ action: z.enum(['Receive', 'Cancel']) }),
    async ({ body, user, ref }) => {
      const po = await change(
        c.purchases,
        { _id: ref, status: 'Ordered' },
        { status: body.action === 'Receive' ? 'Receiving' : 'Cancelled' },
      );
      if (body.action === 'Receive') await receive(c, po);
      await audit(c, user, body.action + ' purchase order', ref);
    },
  );
  post(
    '/wishlist',
    'customer',
    z.object({ productId: txt() }),
    async ({ user, body: { productId } }) => {
      const remove = user.wishlist.includes(productId);
      if (!remove) found(await c.products.findOne({ _id: productId, active: true }));
      await c.users.updateOne(
        { _id: user._id },
        { [remove ? '$pull' : '$addToSet']: { wishlist: productId } },
      );
    },
  );
  post(
    '/cart',
    'customer',
    z.object({ productId: txt(), qty: z.number().int().min(0).max(100) }),
    async ({ user, body }) => {
      const cart = user.cart.filter((i) => i.productId !== body.productId);
      if (body.qty) {
        const p = found(await c.products.findOne({ _id: body.productId, active: true }));
        check(body.qty <= p.stock, 'Only ' + p.stock + ' units available.');
        check(cart.length < 50, 'The cart can hold 50 different products.');
        cart.push(body);
      }
      await c.users.updateOne({ _id: user._id }, { $set: { cart } });
    },
  );
  post(
    '/cart/merge',
    'customer',
    z.object({
      items: z
        .array(z.object({ productId: txt(), qty: z.number().int().min(1).max(100) }))
        .max(50),
    }),
    async ({ user, body }) => {
      const merged = new Map(user.cart.map((l) => [l.productId, l.qty]));
      for (const item of body.items) {
        merged.set(item.productId, (merged.get(item.productId) || 0) + item.qty);
      }
      const cart = [];
      const skipped = [];
      for (const [productId, wanted] of merged) {
        if (cart.length >= 50) {
          skipped.push(productId);
          continue;
        }
        const p = await c.products.findOne({ _id: productId, active: true });
        if (!p || p.stock < 1) {
          skipped.push(productId);
          continue;
        }
        cart.push({ productId, qty: Math.min(wanted, p.stock, 100) });
      }
      await c.users.updateOne({ _id: user._id }, { $set: { cart } });
      return { count: cart.reduce((n, l) => n + l.qty, 0), skipped };
    },
  );
  post(
    '/orders',
    'customer',
    z.object({
      phone: txt(25, 7),
      address: txt(400, 8),
      method: z.enum(methods),
      expectedTotal: money.max(1000000000),
      requestKey: z.uuid(),
    }),
    async ({ user, body }) => {
      const userId = user._id,
        prior = await c.orders.findOne({ userId, requestKey: body.requestKey });
      if (prior) {
        check(prior.status !== 'Reserving', 'Order is processing. Please check your orders.');
        return { id: prior._id };
      }
      check(user.cart.length, 'The cart is empty.');
      const company = await c.settings.findOne({ _id: 'company' });
      if (body.method === 'UPI') check(company?.upi, 'Ask the administrator to set a UPI ID.');
      if (body.method === 'Razorpay') check(gatewayOn, 'Razorpay is not configured.');
      const items = [];
      for (const line of user.cart) {
        const p = await c.products.findOne({ _id: line.productId, active: true });
        check(p && p.stock >= line.qty, 'A product is unavailable. Please update your cart.', 409);
        items.push({ ...line, price: p.price, sku: p.sku, name: p.name, picture: p.picture });
      }
      const total = items.reduce((sum, p) => sum + p.qty * p.price, 0);
      check(total === body.expectedTotal, 'Prices changed. Review your cart and try again.', 409);
      const order = row('ORD', {
        ...body,
        userId,
        name: user.name,
        email: user.email,
        gst: user.gst,
        items,
        total,
        status: 'Reserving',
        payment: 'Pending',
        company,
      });
      await c.orders.insertOne(order);
      try {
        for (const item of items) {
          const update = await c.products.updateOne(
            { _id: item.productId, active: true, stock: { $gte: item.qty }, price: item.price },
            { $inc: { stock: -item.qty }, $set: { ['reservations.' + order._id]: item.qty } },
          );
          check(update.modifiedCount, 'Stock changed while placing the order.', 409);
        }
        await change(
          c.orders,
          { _id: order._id, status: 'Reserving' },
          { status: 'Placed', cleanup: true },
        );
      } catch (err) {
        const pending = await c.orders.findOne({ _id: order._id, status: 'Reserving' });
        if (pending) await unwind(c, pending);
        throw err;
      }
      await release(c, order, false);
      await c.orders.updateOne({ _id: order._id }, { $unset: { cleanup: '' } });
      await c.users.updateOne(
        { _id: userId },
        { $set: { cart: [], address: body.address, phone: body.phone } },
      );
      await notify(c, userId, order._id + ' · Order placed', 'orders');
      return { id: order._id };
    },
  );
  const lookup = async (user, ref) =>
    found(
      await c.orders.findOne({
        _id: ref,
        ...(user.role === 'customer' ? { userId: user._id } : {}),
      }),
    );
  post(
    '/orders/:id/reference',
    'customer',
    z.object({ reference: txt(45, 6) }),
    async ({ user, ref, body }) => {
      await change(
        c.orders,
        { _id: ref, userId: user._id, payment: 'Pending', status: 'Placed', method: 'UPI' },
        body,
      );
    },
  );
  post(
    '/orders/:id/settle',
    admin,
    z.object({ bankRef: txt(80, 4) }),
    async ({ user, ref, body }) => {
      const order = await lookup(user, ref);
      check(
        (order.method === 'UPI' && order.status === 'Placed') ||
          (order.method === 'Cash on delivery' && order.status === 'Delivered'),
        'This payment cannot be recorded yet.',
      );
      await change(
        c.orders,
        { _id: ref, payment: 'Pending' },
        {
          bankRef: body.bankRef.toUpperCase(),
          payment: 'Paid',
          paidAt: new Date(),
          verifiedBy: user.name,
        },
      );
      await audit(c, user, 'Recorded payment after manual check', ref);
      await notify(c, order.userId, ref + ' · Payment recorded', 'orders');
    },
  );
  post(
    '/orders/:id/refund',
    admin,
    z.object({ refundRef: txt(100, 4) }),
    async ({ user, ref, body }) => {
      const o = await change(
        c.orders,
        { _id: ref, payment: 'Refund due' },
        { ...body, payment: 'Refunded' },
      );
      await audit(c, user, 'Recorded external refund', ref);
      await notify(c, o.userId, ref + ' · Refund recorded', 'orders');
    },
  );
  post(
    '/orders/:id/status',
    both,
    z.object({
      status: z.enum([
        'Packed',
        'Shipped',
        'Delivered',
        'Cancelled',
        'Return requested',
        'Returned',
        'Return declined',
      ]),
    }),
    async ({ user, ref, body: { status } }) => {
      const o = await lookup(user, ref);
      const transitions = {
        Placed: ['Cancelled', 'Packed'],
        Packed: ['Shipped', 'Cancelled'],
        Shipped: ['Delivered'],
        Delivered: ['Return requested'],
        'Return requested': ['Returned', 'Return declined'],
      };
      if (user.role === 'customer')
        check(['Cancelled', 'Return requested'].includes(status), 'Admin access required.', 403);
      check(
        transitions[o.status]?.includes(status),
        'Order status has changed or this action is unavailable.',
        409,
      );
      if (status === 'Packed')
        check(
          o.method === 'Cash on delivery' || o.payment === 'Paid',
          'Confirm payment before packing.',
        );
      if (status === 'Return requested')
        check(o.payment === 'Paid', 'Payment must be recorded first. Contact support for help.');
      const values = { status };
      if (['Returned', 'Cancelled'].includes(status)) {
        if (o.linkId && o.payment === 'Pending') {
          const link = await gateway('/' + o.linkId);
          if (confirmed(link, o))
            check(false, 'Refresh payment status before cancelling this order.');
          if (!['expired', 'cancelled'].includes(link.status)) {
            const cancelled = await gateway('/' + o.linkId + '/cancel', {});
            check(cancelled.status === 'cancelled', 'Unable to cancel the payment link.');
          }
        }
        values.restock = true;
        values.payment =
          o.payment === 'Paid' ? 'Refund due' : o.method === 'UPI' ? 'Check bank' : 'Voided';
      }
      const updated = await change(c.orders, { _id: ref, status: o.status }, values);
      if (values.restock) await restock(c, updated);
      await audit(c, user, 'Order · ' + status, ref);
      await notify(c, o.userId, ref + ' · ' + status, 'orders');
    },
  );
  post(
    '/orders/:id/reconcile',
    admin,
    z.object({ received: z.boolean() }),
    async ({ user, ref, body }) => {
      await change(
        c.orders,
        { _id: ref, payment: 'Check bank' },
        { payment: body.received ? 'Refund due' : 'Voided' },
      );
      await audit(c, user, 'Checked cancelled UPI order', ref);
    },
  );
}

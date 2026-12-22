import { useState, useRef } from 'react';
import {
  Heart,
  ShoppingBag,
  ShoppingCart,
  ArrowRight,
  Truck,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { methods } from '../shared';
import {
  Button,
  Action,
  Heading,
  Card,
  Badge,
  Form,
  Details,
  Empty,
  useCRM,
  More,
  rupee,
  SearchBox,
  Back,
  go,
} from './ui';
import { photo } from './orders';
function Favorite({ p }) {
  const { data, requireAuth } = useCRM();
  if (!data.user) {
    return (
      <Button
        kind="secondary square favorite"
        aria-label="Add to wishlist"
        onClick={() => requireAuth('wishlist', 'login', 'Sign in to save items to your wishlist.')}
      >
        <Heart size={18} fill="none" />
      </Button>
    );
  }
  const saved = data.user.wishlist.includes(p._id);
  return (
    <Action
      kind={'secondary square favorite ' + (saved ? 'saved' : '')}
      path="/wishlist"
      data={{ productId: p._id }}
      message={saved ? 'Removed from wishlist' : 'Saved to wishlist'}
      aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
    </Action>
  );
}
function Add({ p, buy = false }) {
  const { data, cartItems, updateCart, requireAuth } = useCRM(),
    qty = cartItems.find((l) => l.productId === p._id)?.qty || 0,
    [busy, setBusy] = useState(false);
  async function click() {
    if (busy || !p.stock) return;
    setBusy(true);
    try {
      const next = buy ? qty || 1 : qty + 1;
      await updateCart(p._id, next, buy ? '' : 'Added to cart');
      if (buy) {
        if (data.user) go('cart');
        else
          requireAuth(
            'cart',
            'login',
            'Sign in or create an account to buy your items. Your cart is saved.',
          );
      }
    } catch {
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      icon={buy ? ArrowRight : ShoppingCart}
      kind={buy ? 'secondary' : ''}
      disabled={busy || !p.stock || (!buy && qty >= p.stock)}
      onClick={click}
    >
      {!p.stock
        ? 'Out of stock'
        : buy
          ? 'Buy Now'
          : qty >= p.stock
            ? 'All units in cart'
            : 'Add to Cart'}
    </Button>
  );
}
function Price({ p }) {
  return (
    <div className="price">
      {rupee(p.price)}
      {p.mrp > p.price && <del>{rupee(p.mrp)}</del>}
    </div>
  );
}
function Stock({ p }) {
  return (
    <Badge>{p.stock > 6 ? 'In stock' : p.stock ? 'Low stock · ' + p.stock : 'Out of stock'}</Badge>
  );
}
export function Shop({ path }) {
  const { data } = useCRM(),
    [q, set] = useState(''),
    [cat, filter] = useState('All products'),
    [sort, order] = useState('Featured'),
    wish = path === 'wishlist' && Boolean(data.user);
  const products = data.products.filter((p) => !wish || data.user.wishlist.includes(p._id)),
    categories = ['All products', ...new Set(products.map((p) => p.category))];
  const visible = products.filter(
    (p) =>
      (cat === 'All products' || p.category === cat) &&
      [p.name, p.category, p.sku].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  if (sort !== 'Featured')
    visible.sort((a, b) =>
      sort === 'Price · low to high' ? a.price - b.price : b.price - a.price,
    );
  return (
    <>
      {wish ? (
        <Heading title="My Wishlist" sub="Your saved products.">
          <Back to="dashboard">Back to Store</Back>
        </Heading>
      ) : (
        <div className="store-banner">
          <div>
            <span className="overline">SmartCRM Store</span>
            <h1>Equip your workspace</h1>
            <p>Discover computers, audio gear and everyday office essentials.</p>
          </div>
          <div className="banner-icons">
            <span>
              <Truck size={18} /> Free delivery
            </span>
            <span>
              <ShoppingBag size={18} /> Track your orders
            </span>
          </div>
        </div>
      )}
      <div className="row wrap">
        <SearchBox value={q} set={set} placeholder="Search the store" />
        <select aria-label="Sort products" value={sort} onChange={(e) => order(e.target.value)}>
          {['Featured', 'Price · low to high', 'Price · high to low'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="tabs">
        {categories.map((c) => (
          <button key={c} className={c === cat ? 'active' : ''} onClick={() => filter(c)}>
            {c}
          </button>
        ))}
      </div>
      {visible.length ? (
        <div className="catalog">
          {visible.map((p) => (
            <article className="card product" key={p._id}>
              <div className="photo">
                <a href={'#product/' + p._id}>
                  <img src={photo(p)} alt={p.name} />
                </a>
                <Favorite p={p} />
              </div>
              <div className="row">
                <small>{p.sku}</small>
                <Stock p={p} />
              </div>
              <a href={'#product/' + p._id}>
                <h2>{p.name}</h2>
              </a>
              <p>{p.description}</p>
              <Price p={p} />
              <div className="actions">
                <Add p={p} />
                <Add p={p} buy />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Card>
          <Empty
            text={
              wish && !products.length
                ? 'Save products using the heart icon.'
                : 'No matching products'
            }
          />
        </Card>
      )}
    </>
  );
}
export function Product({ param }) {
  const { data } = useCRM(),
    p = data.products.find((p) => p._id === param);
  return (
    <>
      <Back to="dashboard">Back to Catalog</Back>
      {p ? (
        <Card className="detail">
          <img src={photo(p)} alt={p.name} />
          <div className="stack">
            <div className="row">
              <Stock p={p} />
              <Favorite p={p} />
            </div>
            <small>
              {p.category} · {p.sku}
            </small>
            <h1>{p.name}</h1>
            <p>{p.description}</p>
            <Price p={p} />
            <div className="actions">
              <Add p={p} />
              <Add p={p} buy />
            </div>
            <Details
              items={[
                ['Available', p.stock + ' units'],
                ['Delivery', 'Free'],
                ['Warehouse', p.warehouse],
              ]}
            />
            <More to="reviews" label="Read customer reviews" />
          </div>
        </Card>
      ) : (
        <Empty text="Product unavailable" />
      )}
    </>
  );
}
export function Cart() {
  const { data, act, cartItems, updateCart, requireAuth } = useCRM(),
    u = data.user,
    key = useRef(crypto.randomUUID()),
    [busy, setBusy] = useState(false);
  const lines = cartItems.map((i) => ({
    ...i,
    p: data.products.find((p) => p._id === i.productId),
  }));
  const amount = lines.reduce((n, i) => n + (i.p?.price || 0) * i.qty, 0);
  const enabled = methods.filter(
    (m) =>
      m === methods[0] || (m === 'UPI' && data.company.upi) || (m === 'Razorpay' && data.gatewayOn),
  );
  async function order(b) {
    const r = await act(
      '/orders',
      { ...b, expectedTotal: amount, requestKey: key.current },
      'Order placed',
    );
    go('orders/' + r.id);
  }
  async function setQty(productId, qty) {
    if (busy) return;
    setBusy(true);
    try {
      await updateCart(productId, qty, 'Cart updated');
    } catch {
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading title="Cart & Checkout" sub={lines.length + ' products'}>
        <Back to="dashboard">Continue shopping</Back>
      </Heading>
      {!lines.length ? (
        <Card>
          <Empty text="Your cart is empty" />
          <div className="center">
            <Button onClick={() => go('dashboard')}>Browse Store</Button>
          </div>
        </Card>
      ) : (
        <div className="two ratio">
          <Card title="Shopping cart">
            {lines.map(({ p, qty, productId }) => {
              const change = (n, Icon, label, disabled) => (
                <Button
                  kind="secondary square"
                  icon={Icon}
                  aria-label={label}
                  disabled={busy || disabled}
                  onClick={() => setQty(productId, n)}
                />
              );
              return (
                <div className="cart-line" key={productId}>
                  {p && <img src={photo(p)} alt="" />}
                  <div>
                    <strong>{p?.name || 'Product no longer listed'}</strong>
                    <small>{p ? rupee(p.price * qty) : 'Remove this product to continue'}</small>
                    {p && qty > p.stock && <small className="late">Only {p.stock} available</small>}
                  </div>
                  <div className="actions">
                    {change(qty - 1, Minus, 'Reduce quantity', qty === 1)}
                    <b>{qty}</b>
                    {change(qty + 1, Plus, 'Add one more', !p || qty >= p.stock)}
                    {change(0, Trash2, 'Remove item', false)}
                  </div>
                </div>
              );
            })}
            <Details
              items={[
                ['Delivery', 'Free'],
                ['Total', <strong>{rupee(amount)}</strong>],
              ]}
            />
          </Card>
          <Card title="Delivery & payment">
            {u ? (
              <Form
                fields={[
                  ['phone', 'Phone number', 'tel', { minLength: 7 }],
                  ['address', 'Delivery address', 'textarea', { minLength: 8 }],
                  ['method', 'Payment method', enabled],
                ]}
                initial={{ phone: u.phone, address: u.address, method: enabled[0] }}
                onSave={order}
                submit={'Place order · ' + rupee(amount)}
              >
                <p className="notice">
                  Cash is collected on delivery.
                  {enabled.length > 1 ? ' For online payment, open the order after checkout.' : ''}
                  {data.gatewayTest ? ' Razorpay is in test mode.' : ''}
                </p>
              </Form>
            ) : (
              <div className="stack">
                <p className="notice">
                  Sign in or create a customer account to complete your purchase of{' '}
                  <b>{rupee(amount)}</b>. Your cart items will stay saved.
                </p>
                <Button
                  icon={ArrowRight}
                  onClick={() =>
                    requireAuth(
                      'cart',
                      'login',
                      'Sign in to complete your purchase. Your cart items are saved.',
                    )
                  }
                >
                  Sign In to Buy · {rupee(amount)}
                </Button>
                <Button
                  kind="secondary"
                  onClick={() =>
                    requireAuth(
                      'cart',
                      'register',
                      'Create a customer account to complete your purchase.',
                    )
                  }
                >
                  Create Account to Buy
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}

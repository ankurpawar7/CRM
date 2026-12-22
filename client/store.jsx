import '@fontsource-variable/inter/index.css';
import './style.css';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Store,
  ShoppingBag,
  Heart,
  ShoppingCart,
  Star,
  Headphones,
  UserCircle,
  LogOut,
  LogIn,
  Bell,
  Menu,
  X,
  CheckCircle2,
  CircleAlert,
  ShieldCheck,
} from 'lucide-react';
import { Context, Logo, Button, Card, Form, Modal, Back, go, useCRM, Empty, Action, dateLabel } from './ui';
import { API_URL } from './config';
import { Shop, Product, Cart } from './shop';
import { Orders } from './orders';
import { Tickets, Reviews, Profile } from './support';

const GUEST_CART_KEY = 'smartcrm_guest_cart';
function readGuestCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (l) =>
        l &&
        typeof l.productId === 'string' &&
        Number.isInteger(l.qty) &&
        l.qty > 0 &&
        l.qty <= 100,
    );
  } catch {
    return [];
  }
}
function saveGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {}
}
async function api(path, body) {
  const res = await fetch(
    API_URL + '/api' + path,
    body !== undefined
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await res.json().catch(() => ({ error: 'Server unavailable. Please try again.' }));
  if (!res.ok)
    throw Object.assign(new Error(data.error || 'Unable to complete request.'), {
      status: res.status,
    });
  return data;
}
function Notifications() {
  const { data, close } = useCRM();
  return (
    <>
      <div className="list">
        {!data.notifications.length && <Empty text="You're all caught up" />}
        {data.notifications.map((n) => (
          <a key={n._id} href={'#' + n.path} onClick={close} className="list-item">
            <div>
              <strong>
                {!n.read ? '● ' : ''}
                {n.message}
              </strong>
              <small>{dateLabel(n.created)}</small>
            </div>
          </a>
        ))}
      </div>
      {data.notifications.some((n) => !n.read) && (
        <Action path="/account/read" after={close} message="Notifications marked as read">
          Mark all as read
        </Action>
      )}
    </>
  );
}
function CustomerAuth({ mode, message, onSuccess, param }) {
  const { act, data } = useCRM(),
    [sent, setSent] = useState(false);
  const register = mode === 'register',
    forgot = mode === 'forgot',
    reset = mode === 'reset';
  const pass = [
    'password',
    register || reset ? 'New password' : 'Password',
    'password',
    {
      autoComplete: register || reset ? 'new-password' : 'current-password',
      minLength: register || reset ? 10 : 1,
      placeholder: register || reset ? 'At least 10 characters' : 'Enter your password',
    },
  ];
  const email = ['email', 'Email address', 'email', { autoComplete: 'email' }];
  const fields = register
    ? [['name', 'Full name'], email, pass]
    : forgot
      ? [email]
      : reset
        ? [pass]
        : [
            ['login', 'Email address', 'email', { autoComplete: 'username' }],
            pass,
            ['remember', 'Keep me signed in for 7 days', 'checkbox'],
          ];
  async function save(values) {
    if (forgot) {
      await act('/auth/forgot', values, '');
      setSent(true);
      return;
    }
    if (reset) {
      await act('/auth/reset', { ...values, code: param }, 'Password changed. Please sign in.');
      go('login');
      return;
    }
    const payload = register ? values : { ...values, role: 'customer' };
    await api(register ? '/auth/register' : '/auth/login', payload);
    await onSuccess();
  }
  return (
    <div className="auth-wrap" style={{ margin: '1rem auto' }}>
      <Back to="dashboard">Continue browsing store</Back>
      <Card className="auth">
        <Logo to="dashboard" />
        <div className="center">
          <span className="eyebrow">
            <ShieldCheck size={15} />
            {forgot || reset ? 'Account recovery' : 'Customer Account'}
          </span>
          <h1>
            {forgot
              ? 'Forgot password?'
              : reset
                ? 'Choose a new password'
                : register
                  ? 'Create your account'
                  : 'Sign In to SmartCRM Store'}
          </h1>
        </div>
        {!forgot && !reset && (
          <div className="tabs" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className={!register ? 'active' : ''}
              onClick={() => go('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={register ? 'active' : ''}
              onClick={() => go('register')}
            >
              Sign Up
            </button>
          </div>
        )}
        {message && !forgot && !reset && <p className="notice">{message}</p>}
        {forgot && (!data.emailOn || sent) ? (
          <p className="notice">
            {sent
              ? 'If your email matches an account, a recovery link will arrive shortly.'
              : 'Email recovery is off. Ask the store administrator to reset your password.'}
          </p>
        ) : (
          <Form
            key={mode}
            fields={fields}
            onSave={save}
            submit={
              forgot
                ? 'Send reset link'
                : reset
                  ? 'Reset password'
                  : register
                    ? 'Create Account & Continue'
                    : 'Sign In & Continue'
            }
          />
        )}
        {!forgot && !reset && !register && (
          <a className="text-link" href="#forgot">
            Forgot password?
          </a>
        )}
        {!forgot && !reset && (
          <div className="auth-foot">
            {register ? 'Already have an account?' : 'New customer?'}{' '}
            <a href={register ? '#login' : '#register'}>
              {register ? 'Sign in' : 'Create an account'}
            </a>
          </div>
        )}
      </Card>
    </div>
  );
}
const storeMenu = [
  ['dashboard', 'Store', Store, Shop, false],
  ['orders', 'Orders', ShoppingBag, Orders, true],
  ['wishlist', 'Wishlist', Heart, Shop, true],
  ['cart', 'Cart', ShoppingCart, Cart, false],
  ['reviews', 'Reviews', Star, Reviews, false],
  ['tickets', 'Support', Headphones, Tickets, true],
  ['profile', 'My Profile', UserCircle, Profile, true],
];
function StoreApp() {
  const [data, setData] = useState(),
    [problem, fail] = useState(''),
    [hash, setHash] = useState(location.hash),
    [dialog, setDialog] = useState(null),
    [notice, setNotice] = useState(null),
    [open, toggle] = useState(false),
    [guestCart, setGuestCart] = useState(() => readGuestCart()),
    [authPrompt, setAuthPrompt] = useState('');
  const serial = useRef(0),
    timer = useRef(),
    modalId = useRef(0),
    afterAuth = useRef('dashboard'),
    guestCartRef = useRef(guestCart);
  guestCartRef.current = guestCart;
  const toast = (text, error = false) => {
    clearTimeout(timer.current);
    setNotice({ text, error });
    timer.current = setTimeout(() => setNotice(null), 3800);
  };
  const close = () => setDialog(null);
  const refresh = useCallback(async () => {
    const seq = ++serial.current;
    const state = await api('/state');
    if (state.user) {
      if (seq === serial.current) {
        setData(state);
        fail('');
      }
      return state;
    }
    const pub = await api('/catalog');
    const merged = {
      user: null,
      emailOn: Boolean(state.emailOn),
      gatewayOn: pub.gatewayOn,
      gatewayTest: pub.gatewayTest,
      company: pub.company,
      products: pub.products,
      reviews: pub.reviews,
      orders: [],
      tickets: [],
      notifications: [],
    };
    if (seq === serial.current) {
      setData(merged);
      fail('');
      setDialog(null);
    }
    return merged;
  }, []);
  useEffect(() => {
    const update = () => {
      setHash(location.hash);
      close();
      toggle(false);
      window.scrollTo(0, 0);
    };
    const onFocus = () => {
      if (!document.hidden) refresh().catch(() => fail('Connection lost. Retrying…'));
    };
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('hashchange', update);
    refresh().catch((e) => fail(e.message));
    const interval = setInterval(() => {
      if (!document.hidden) refresh().catch(() => fail('Connection lost. Retrying…'));
    }, 30000);
    return () => {
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('hashchange', update);
      clearInterval(interval);
    };
  }, [refresh]);
  async function act(path, body = {}, message = 'Saved') {
    try {
      const result = await api(path, body);
      await refresh().catch(() => fail('Action saved. Refresh to see the latest data.'));
      if (message) toast(message);
      return result;
    } catch (e) {
      if (e.status === 401 || e.status === 409) await refresh().catch(() => {});
      toast(e.message, true);
      throw e;
    }
  }
  const updateCart = async (productId, qty, message = 'Cart updated') => {
    if (data?.user) {
      return act('/cart', { productId, qty }, message);
    }
    const next = guestCartRef.current.filter((l) => l.productId !== productId);
    if (qty > 0) {
      const p = data?.products.find((item) => item._id === productId);
      if (!p) {
        toast('Product is no longer available.', true);
        throw new Error('Product is no longer available.');
      }
      if (qty > p.stock) {
        toast('Only ' + p.stock + ' units available.', true);
        throw new Error('Only ' + p.stock + ' units available.');
      }
      if (next.length >= 50) {
        toast('The cart can hold 50 different products.', true);
        throw new Error('Cart limit reached.');
      }
      next.push({ productId, qty: Math.min(qty, 100) });
    }
    saveGuestCart(next);
    setGuestCart(next);
    if (message) toast(message);
  };
  const requireAuth = (nextHash = 'dashboard', mode = 'login', msg = '') => {
    afterAuth.current = nextHash;
    setAuthPrompt(msg);
    if (msg) toast(msg);
    go(mode);
  };
  const finishAuth = async () => {
    const items = guestCartRef.current;
    let skipped = 0;
    if (items.length) {
      try {
        const res = await api('/cart/merge', { items });
        skipped = res.skipped?.length || 0;
        saveGuestCart([]);
        setGuestCart([]);
      } catch (e) {
        toast(e.message, true);
      }
    }
    await refresh();
    const dest = afterAuth.current || 'dashboard';
    afterAuth.current = 'dashboard';
    setAuthPrompt('');
    if (items.length) {
      toast(
        skipped
          ? 'Signed in. Some unavailable items were skipped from your cart.'
          : 'Signed in. Your cart is ready for checkout.',
      );
    } else {
      toast('Signed in');
    }
    go(dest);
  };
  const [rawPath, param] = hash.slice(1).split('/');
  const path = rawPath || 'dashboard';
  const authMode = ['login', 'register', 'forgot', 'reset'].includes(path) ? path : '';
  const u = data?.user || null;
  const cartItems = u ? u.cart : guestCart;
  const cartCount = cartItems.reduce((n, l) => n + l.qty, 0);
  const matched =
    storeMenu.find(([k]) => k === path) ||
    (path === 'product' ? ['product', 'Product', Store, Product, false] : storeMenu[0]);
  const [route, title, , Page, needsAuth] = matched;
  useEffect(() => {
    document.title = (authMode ? 'Sign In' : title) + ' | SmartCRM Store';
  }, [authMode, title]);
  if (!data)
    return (
      <div className="loading">
        <Logo to="dashboard" />
        {problem ? (
          <>
            <p>{problem}</p>
            <Button onClick={() => location.reload()}>Retry</Button>
          </>
        ) : (
          'Opening SmartCRM Store…'
        )}
      </div>
    );
  const visibleMenu = u
    ? storeMenu
    : storeMenu.filter(([k]) => ['dashboard', 'cart', 'orders', 'wishlist', 'reviews'].includes(k));
  const nav = (
    <nav>
      {visibleMenu.map(([key, label, Icon, , protectedRoute]) => {
        const count =
          key === 'cart' ? cartCount : key === 'wishlist' && u ? u.wishlist.length : 0;
        return (
          <a
            key={key}
            href={'#' + key}
            className={!authMode && route === key ? 'active' : ''}
            onClick={(e) => {
              toggle(false);
              if (protectedRoute && !u) {
                e.preventDefault();
                requireAuth(key, 'login', 'Sign in or create an account to view ' + label + '.');
              }
            }}
            title={label}
          >
            <Icon size={18} />
            <span>{label}</span>
            {count > 0 && <b>{count}</b>}
          </a>
        );
      })}
    </nav>
  );
  const logout = async () => {
    try {
      await act('/auth/logout', {}, 'Signed out');
      go('dashboard');
    } catch {}
  };
  let content;
  if (authMode) {
    if (u && ['login', 'register'].includes(authMode)) {
      content = <Shop path="dashboard" />;
    } else {
      content = (
        <CustomerAuth
          mode={authMode}
          param={param}
          message={authPrompt}
          onSuccess={finishAuth}
        />
      );
    }
  } else if (needsAuth && !u) {
    content = (
      <CustomerAuth
        mode="login"
        message={authPrompt || 'Sign in or create an account to continue.'}
        onSuccess={finishAuth}
      />
    );
  } else {
    content = <Page key={route + (param || '')} path={route} param={param} />;
  }
  return (
    <Context.Provider
      value={{
        data,
        act,
        toast,
        refresh,
        close,
        cartItems,
        updateCart,
        requireAuth,
        modal: (titleText, body, large) =>
          setDialog({ title: titleText, body, large, id: ++modalId.current }),
      }}
    >
      {problem && <div className="error">{problem}</div>}
      <div className={'shell shop ' + (open ? 'open' : '')}>
        {open && <button aria-label="Close menu" className="scrim" onClick={() => toggle(false)} />}
        <aside>
          <div className="side-brand">
            <Logo to="dashboard" />
            <Button
              kind="plain mobile square"
              icon={X}
              onClick={() => toggle(false)}
              aria-label="Close navigation"
            />
          </div>
          <div className="side-label">SmartCRM Store</div>
          {nav}
          <div className="side-end">
            {u ? (
              <Button kind="plain" icon={LogOut} onClick={logout} title="Log out">
                <span>Log out</span>
              </Button>
            ) : (
              <Button
                kind="plain"
                icon={LogIn}
                onClick={() => {
                  toggle(false);
                  requireAuth('dashboard', 'login', '');
                }}
              >
                <span>Sign In</span>
              </Button>
            )}
          </div>
        </aside>
        <div className="body">
          <header className="top">
            <div className="top-inner">
              <Button
                kind="mobile square plain"
                icon={Menu}
                aria-label="Open navigation"
                onClick={() => toggle(true)}
              />
              <Logo to="dashboard" />
              {nav}
              <div className="tools">
                <a href="#cart" aria-label="Cart" className="mobile cart-mini">
                  <ShoppingCart size={19} />
                  {cartCount}
                </a>
                {u ? (
                  <>
                    <Button
                      className="bell"
                      kind="plain square"
                      aria-label="Notifications"
                      title="Notifications"
                      icon={Bell}
                      onClick={() => modal('Notifications', <Notifications />)}
                    >
                      {data.notifications.some((n) => !n.read) && <i />}
                    </Button>
                    <a className="identity" href="#profile">
                      <span className="person">
                        {u.name
                          .split(' ')
                          .slice(0, 2)
                          .map((x) => x[0])
                          .join('')
                          .toUpperCase()}
                      </span>
                      <div>
                        <strong>{u.name}</strong>
                        <small>Customer</small>
                      </div>
                    </a>
                    <Button kind="plain" icon={LogOut} onClick={logout} title="Log out">
                      <span>Log out</span>
                    </Button>
                  </>
                ) : (
                  <div className="actions">
                    <Button
                      kind="secondary small"
                      onClick={() => requireAuth(route === 'cart' ? 'cart' : 'dashboard', 'login', '')}
                    >
                      Sign In
                    </Button>
                    <Button
                      kind="small"
                      onClick={() =>
                        requireAuth(route === 'cart' ? 'cart' : 'dashboard', 'register', '')
                      }
                    >
                      Sign Up
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="workspace">{content}</main>
        </div>
      </div>
      {dialog && (
        <Modal key={dialog.id} close={close} title={dialog.title} large={dialog.large}>
          {dialog.body}
        </Modal>
      )}
      {notice && (
        <div role="status" className={'toast ' + (notice.error ? 'red' : '')}>
          {notice.error ? <CircleAlert size={19} /> : <CheckCircle2 size={19} />}
          {notice.text}
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.getElementById('root')).render(<StoreApp />);

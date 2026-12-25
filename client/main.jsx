import '@fontsource-variable/inter/index.css';
import './style.css';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Boxes,
  Wallet,
  ClipboardList,
  CalendarDays,
  UserCircle,
  Headphones,
  Star,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  RefreshCw,
  CheckCircle2,
  CircleAlert,
  PanelLeft,
  Clock,
  Network,
  ReceiptText,
  Heart,
} from 'lucide-react';
import { Context, Logo, Button, Modal, go, useCRM, Empty, Action, dateLabel } from './ui';
import { API_URL } from './config';
import { Public } from './public';
import { Admin, Leads, Inventory, Payments, Company } from './admin';
import { Staff, Team, Attendance, Leave, Tasks, Salary } from './people';
import { Orders } from './orders';
import { Tickets, Reviews, Profile } from './support';
import { Shop, Product, Cart } from './shop';

// Customer routes for the store
const storeDashboard = ['dashboard', 'Store', LayoutDashboard, Shop],
  storeOrders = ['orders', 'My Orders', ShoppingBag, Orders],
  storeCart = ['cart', 'Cart', ShoppingBag, Cart],
  storeWishlist = ['wishlist', 'Wishlist', Heart, Shop];
const customerMenus = {
  customer: [
    storeDashboard,
    storeCart,
    storeWishlist,
    storeOrders,
    tickets,
    reviews,
    profile,
  ],
};
const dashboard = ['dashboard', 'Overview', LayoutDashboard, Admin],
  leads = ['leads', 'Sales Pipeline', Network, Leads],
  orders = ['orders', 'Orders', ShoppingBag, Orders],
  tasks = ['tasks', 'Tasks', ClipboardList, Tasks],
  attendance = ['attendance', 'Attendance', Clock, Attendance],
  leave = ['leave', 'Leave Requests', CalendarDays, Leave],
  salary = ['salary', 'Payroll', Wallet, Salary],
  tickets = ['tickets', 'Support Tickets', Headphones, Tickets],
  reviews = ['reviews', 'Reviews', Star, Reviews],
  profile = ['profile', 'My Profile', UserCircle, Profile];
const menus = {
  admin: [
    dashboard,
    leads,
    ['inventory', 'Inventory & Suppliers', Boxes, Inventory],
    orders,
    ['payments', 'Payments & Reports', ReceiptText, Payments],
    ['team', 'People', Users, Team],
    tasks,
    attendance,
    leave,
    salary,
    tickets,
    reviews,
    ['company', 'Company Settings', Settings, Company],
    profile,
  ],
  employee: [
    ['dashboard', 'Dashboard', LayoutDashboard, Staff],
    attendance,
    ['leave', 'My Leave', CalendarDays, Leave],
    tasks,
    leads,
    ['salary', 'Salary & Payslips', Wallet, Salary],
    tickets,
    profile,
  ],
};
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
function Shell({ path, param }) {
  const { data, act, modal, refresh, toast } = useCRM();
  const { user: u } = data;
  
  // Use customer menu for customers, otherwise use default menu
  const menus = {
    admin: [
      ['dashboard', 'Overview', LayoutDashboard, Admin],
      ['leads', 'Sales Pipeline', Network, Leads],
      ['inventory', 'Inventory & Suppliers', Boxes, Inventory],
      ['orders', 'Orders', ShoppingBag, Orders],
      ['payments', 'Payments & Reports', ReceiptText, Payments],
      ['team', 'People', Users, Team],
      ['tasks', 'Tasks', ClipboardList, Tasks],
      ['attendance', 'Attendance', Clock, Attendance],
      ['leave', 'Leave Requests', CalendarDays, Leave],
      ['salary', 'Payroll', Wallet, Salary],
      ['tickets', 'Support Tickets', Headphones, Tickets],
      ['reviews', 'Reviews', Star, Reviews],
      ['company', 'Company Settings', Settings, Company],
      ['profile', 'My Profile', UserCircle, Profile],
    ],
    employee: [
      ['dashboard', 'Dashboard', LayoutDashboard, Staff],
      ['attendance', 'Attendance', Clock, Attendance],
      ['leave', 'My Leave', CalendarDays, Leave],
      ['tasks', 'Tasks', ClipboardList, Tasks],
      ['leads', 'My Sales Leads', Network, Leads],
      ['salary', 'Salary & Payslips', Wallet, Salary],
      ['tickets', 'Support Tickets', Headphones, Tickets],
      ['profile', 'My Profile', UserCircle, Profile],
    ],
    customer: [
      ['dashboard', 'Store', LayoutDashboard, Shop],
      ['cart', 'Cart', ShoppingBag, Cart],
      ['wishlist', 'Wishlist', Heart, Shop],
      ['orders', 'My Orders', ShoppingBag, Orders],
      ['tickets', 'Support Tickets', Headphones, Tickets],
      ['reviews', 'Reviews', Star, Reviews],
      ['profile', 'My Profile', UserCircle, Profile],
    ],
  };
  const menu = menus[u.role] || menus.admin;
  const [open, toggle] = useState(false),
    [mini, collapse] = useState(false);
  const [route, title, , Page] = menu.find(([k]) => k === path) || menu[0];
  useEffect(() => {
    toggle(false);
    document.title = title + ' | SmartCRM';
  }, [path, title]);
  const count = (k) =>
    u.role === 'admin'
      ? {
          leave: data.leaves.filter((l) => l.status === 'Pending').length,
          tickets: data.tickets.filter((t) => t.status === 'Open').length,
          reviews: data.reviews.filter((r) => r.status === 'Pending').length,
        }[k]
      : 0;
  const nav = (
    <nav>
      {menu.map(([key, label, Icon]) => (
        <a
          key={key}
          href={'#' + key}
          className={route === key ? 'active' : ''}
          onClick={() => toggle(false)}
          title={label}
        >
          <Icon size={18} />
          <span>{label}</span>
          {count(key) > 0 && <b>{count(key)}</b>}
        </a>
      ))}
    </nav>
  );
  const logout = async () => {
    try {
      await act('/auth/logout', {}, 'Signed out');
      go('home');
    } catch {}
  };
  const notice = (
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
  );
  const avatar = (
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
        <small>{u.department || u.role}</small>
      </div>
    </a>
  );
  const logoutBtn = (
    <Button kind="plain" icon={LogOut} onClick={logout} title="Log out">
      <span>Log out</span>
    </Button>
  );
  return (
    <div className={'shell ' + (open ? 'open ' : '') + (mini ? 'mini' : '')}>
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
        <div className="side-label">{u.role} workspace</div>
        {nav}
        <div className="side-end">{logoutBtn}</div>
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
            <Button
              kind="collapse square plain"
              icon={PanelLeft}
              title="Toggle sidebar"
              aria-label="Toggle sidebar"
              onClick={() => collapse(!mini)}
            />
            <span className="crumb">
              {u.role} Portal <em>/</em> <strong>{title}</strong>
            </span>
            <div className="tools">
              <Button
                kind="plain square"
                icon={RefreshCw}
                aria-label="Refresh data"
                title="Refresh data"
                onClick={() =>
                  refresh()
                    .then(() => toast('Data refreshed'))
                    .catch((e) => toast(e.message, true))
                }
              />
              {notice}
              {avatar}
            </div>
          </div>
        </header>
        <main className="workspace">
          <Page key={route + (param || '')} path={route} param={param} />
        </main>
      </div>
    </div>
  );
}
function App() {
  const [data, setData] = useState(),
    [problem, fail] = useState(''),
    [hash, route] = useState(location.hash),
    [dialog, setDialog] = useState(null),
    [notice, setNotice] = useState(null);
  const serial = useRef(0),
    timer = useRef(),
    modalId = useRef(0);
  const toast = (text, error = false) => {
    clearTimeout(timer.current);
    setNotice({ text, error });
    timer.current = setTimeout(() => setNotice(null), 3800);
  };
  const close = () => setDialog(null);
  const refresh = useCallback(async () => {
    const seq = ++serial.current;
    const state = await api('/state');
    if (seq === serial.current) {
      setData(state);
      fail('');
      if (!state.user) setDialog(null);
    }
    return state;
  }, []);
  useEffect(() => {
    const update = () => {
      route(location.hash);
      close();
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
  const [path, param] = hash.slice(1).split('/');
  if (!data)
    return (
      <div className="loading">
        <Logo />
        {problem ? (
          <>
            <p>{problem}</p>
            <Button onClick={() => location.reload()}>Retry</Button>
          </>
        ) : (
          'Opening SmartCRM…'
        )}
      </div>
    );
  return (
    <Context.Provider
      value={{
        data,
        act,
        toast,
        refresh,
        close,
        modal: (title, body, large) => setDialog({ title, body, large, id: ++modalId.current }),
      }}
    >
      {problem && <div className="error">{problem}</div>}
      {data.user ? (
        <Shell path={path} param={param} />
      ) : (
        <Public key={hash} path={path} param={param} />
      )}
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
createRoot(document.getElementById('root')).render(<App />);

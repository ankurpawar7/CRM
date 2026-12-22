import { useState } from 'react';
import {
  ArrowRight,
  Store,
  BriefcaseBusiness,
  ShieldCheck,
  ChartNoAxesCombined,
  CheckCircle2,
  Users,
  Boxes,
  Headphones,
  LineChart,
  Monitor,
  IndianRupee,
  CalendarDays,
  Shield,
  Layers3,
} from 'lucide-react';
import { Logo, Button, Card, Form, Back, go, useCRM } from './ui';
const roles = [
  [
    'employee',
    'Employee',
    BriefcaseBusiness,
    'Clock in, check your tasks and keep track of your leave.',
    'Attendance & leave',
    'Salary & payslips',
  ],
  [
    'admin',
    'Admin',
    ShieldCheck,
    'Manage sales, stock, customer orders and your team.',
    'CRM & inventory',
    'HR & reporting',
  ],
];
function Portals() {
  return (
    <div className="portal-grid">
      {roles.map(([key, name, Icon, sub, a, b], i) => (
        <a key={key} className="card portal" href={'#login/' + key}>
          <span className={'icon c' + i}>
            <Icon size={25} />
          </span>
          <h2>{name} Portal</h2>
          <p>{sub}</p>
          {[a, b].map((t) => (
            <span className="point" key={t}>
              <CheckCircle2 size={16} />
              {t}
            </span>
          ))}
          <strong>
            Continue to {name} Login <ArrowRight size={16} />
          </strong>
        </a>
      ))}
    </div>
  );
}
function Preview() {
  const [view, set] = useState(0);
  return (
    <div className="preview">
      <div className="preview-top">
        <span className="dots">● ● ●</span>
        <span>SmartCRM / Overview</span>
        <b>Sample data</b>
      </div>
      <div className="preview-body">
        <div className="rail">
          {[Layers3, LineChart, Boxes, Users, CalendarDays, Headphones].map((Icon, i) => (
            <span key={i}>
              <Icon size={17} />
            </span>
          ))}
        </div>
        <div className="p-content">
          <div className="row">
            <h3>Business overview</h3>
            <span className="person">SN</span>
          </div>
          <div className="p-metrics">
            {[
              ['Revenue', '₹48,92,400', '+14.2%'],
              ['Orders', '1,284', '+8.1%'],
              ['Active staff', '142 / 150', '94.7%'],
            ].map(([label, n, d]) => (
              <div key={label}>
                <small>{label}</small>
                <b>{n}</b>
                <em>{d}</em>
              </div>
            ))}
          </div>
          <div className="chart">
            <div className="row">
              <b>{view ? 'Order volume' : 'Sales overview'}</b>
              <button onClick={() => set(1 - view)}>
                {view ? 'Revenue' : 'Orders'} <ArrowRight size={11} />
              </button>
            </div>
            <svg viewBox="0 0 400 125" aria-label="Sample monthly totals" role="img">
              <defs>
                <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#3876f9" stopOpacity=".26" />
                  <stop offset="100%" stopColor="#3876f9" stopOpacity=".02" />
                </linearGradient>
              </defs>
              {[15, 45, 75, 105].map((y) => (
                <line
                  key={y}
                  x1="0"
                  x2="400"
                  y1={y}
                  y2={y}
                  stroke="#e5ebf3"
                  strokeDasharray="4 4"
                />
              ))}
              {view ? (
                [40, 67, 58, 82, 70, 99, 79, 85, 94, 103, 89, 109].map((h, i) => (
                  <rect
                    key={i}
                    x={i * 33 + 5}
                    y={115 - h}
                    width={19}
                    height={h}
                    rx="4"
                    fill="#316ce7"
                  />
                ))
              ) : (
                <>
                  <path
                    id="curve"
                    d="M0 98 C22 97 26 69 52 77 S86 94 110 64 S147 47 163 53 S191 84 222 57 S268 19 291 36 S319 55 342 32 S376 29 398 8"
                    stroke="#2563eb"
                    fill="none"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M0 98 C22 97 26 69 52 77 S86 94 110 64 S147 47 163 53 S191 84 222 57 S268 19 291 36 S319 55 342 32 S376 29 398 8 V119 H0Z"
                    fill="url(#fade)"
                  />
                </>
              )}
            </svg>
            <div className="row">
              {['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((x) => (
                <small key={x}>{x}</small>
              ))}
            </div>
          </div>
          <div className="row p-bottom">
            <span className="icon c1">
              <IndianRupee size={16} />
            </span>
            <div>
              <b>Recent settlement</b>
              <small>Order ORD-8841</small>
            </div>
            <b>₹74,990</b>
            <em>Paid</em>
          </div>
        </div>
      </div>
    </div>
  );
}
function Home() {
  const { act, modal, data } = useCRM();
  const scroll = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const storeUrl = data.storeUrl || 'http://localhost:5001';
  return (
    <div className="landing">
      <header className="public-nav">
        <div className="container">
          <Logo />
          <nav>
            {['Home', 'Portals', 'Features', 'Contact'].map((s) => (
              <button key={s} onClick={() => scroll(s)}>
                {s}
              </button>
            ))}
          </nav>
          <div className="actions">
            <a className="btn secondary" href={storeUrl} target="_blank" rel="noopener noreferrer">
              <Store size={17} /> Customer Store
            </a>
            <a className="btn primary" href="#login/admin">
              Admin Portal
            </a>
          </div>
        </div>
      </header>
      <section id="Home" className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">
              <ShieldCheck size={16} />
              Built for Indian businesses
            </span>
            <h1>
              One Smart Platform.
              <br />
              <span>Complete Business Control.</span>
            </h1>
            <p>
              Manage sales, orders, inventory and payroll in one place. Customer orders placed on
              the separate storefront sync automatically to Admin.
            </p>
            <div className="actions">
              <a
                className="btn primary"
                href="#login/admin"
                onClick={(e) => { e.preventDefault(); go('login/admin'); }}
              >
                <ShieldCheck size={17} /> Admin Portal
              </a>
              <a
                className="btn secondary"
                href="#login/employee"
                onClick={(e) => { e.preventDefault(); go('login/employee'); }}
              >
                <BriefcaseBusiness size={17} /> Employee Portal
              </a>
              <a
                className="btn secondary"
                href={storeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Store size={17} /> Open Customer Store
              </a>
              <Button
                kind="secondary"
                icon={Monitor}
                onClick={() => modal('Dashboard preview', <Preview />, true)}
              >
                View Preview
              </Button>
            </div>
            <div className="hero-points">
              <span>
                <Shield size={16} />
                Role-based access
              </span>
              <span>
                <IndianRupee size={16} />
                INR billing
              </span>
              <span>
                <CalendarDays size={16} />
                IST attendance
              </span>
            </div>
          </div>
          <Preview />
        </div>
      </section>
      <section id="Portals" className="container public-section">
        <div className="center">
          <span className="overline">Team Portals</span>
          <h2>Choose your workspace</h2>
          <p className="portal-subtext">Select your role to access SmartCRM features</p>
        </div>
        <Portals />
      </section>
      <section id="Features" className="feature-section">
        <div className="container">
          <div>
            <span className="overline">Business tools</span>
            <h2>From first enquiry to delivery</h2>
          </div>
          <div className="feature-list">
            {[
              [
                ChartNoAxesCombined,
                'Sales pipeline',
                'Assign leads and schedule follow-ups at every stage.',
              ],
              [
                Boxes,
                'Stock & orders',
                'Receive purchase orders and track deliveries, returns and refunds.',
              ],
              [
                Users,
                'People & payroll',
                'Review attendance, decide leave requests and issue payslips.',
              ],
              [
                Headphones,
                'Customer support',
                'Track tickets, respond to complaints and moderate reviews.',
              ],
            ].map(([Icon, title, copy]) => (
              <div key={title}>
                <Icon />
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="Contact" className="container public-section contact">
        <div>
          <span className="overline">Contact</span>
          <h2>Talk to the sales team</h2>
          <p>
            Tell us about your business and what you need help with. Your message goes straight to
            the sales pipeline.
          </p>
        </div>
        <Card>
          <Form
            cols
            fields={[
              ['name', 'Full name'],
              ['email', 'Work email', 'email'],
              ['company', 'Company'],
              ['notes', 'How can we help?', 'textarea'],
            ]}
            submit="Send enquiry"
            onSave={async (data, form) => {
              await act('/contact', data, 'Your enquiry was sent');
              form.reset();
            }}
          />
        </Card>
      </section>
      <footer>
        <div className="container row">
          <Logo />
          <span>SmartCRM · Business Management</span>
        </div>
      </footer>
    </div>
  );
}
export function Public({ path, param }) {
  const { act, data } = useCRM(),
    [sent, setSent] = useState(false);
  if (!['portals', 'login', 'forgot', 'reset'].includes(path)) return <Home />;
  const portal = roles.find((r) => r[0] === param) || roles[0];
  const [role, name, Icon] = portal;
  const storeUrl = data.storeUrl || 'http://localhost:5001';
  if (path === 'portals')
    return (
      <main className="container portal-page">
        <Back to="home">Back to home</Back>
        <div className="center">
          <Logo />
          <h1>Choose Your SmartCRM Portal</h1>
          <p>
            Select your team role to sign in. Customers can browse and shop at the{' '}
            <a className="text-link" href={storeUrl} target="_blank" rel="noopener noreferrer">
              Customer Store website
            </a>
            .
          </p>
        </div>
        <Portals />
      </main>
    );
  const forgot = path === 'forgot',
    reset = path === 'reset';
  const pass = [
    'password',
    reset ? 'New password' : 'Password',
    'password',
    {
      autoComplete: reset ? 'new-password' : 'current-password',
      minLength: reset ? 10 : 1,
      placeholder: reset ? 'At least 10 characters' : 'Enter your password',
    },
  ];
  const email = ['email', 'Email address', 'email', { autoComplete: 'email' }];
  const fields = forgot
    ? [email]
    : reset
      ? [pass]
      : [
          [
            'login',
            role === 'employee' ? 'Employee ID or work email' : 'Email address',
            role === 'employee' ? 'text' : 'email',
            { autoComplete: 'username' },
          ],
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
      go('portals');
      return;
    }
    await act('/auth/login', { ...values, role }, '');
    go('dashboard');
  }
  return (
    <main className="auth-page">
      <div className="auth-wrap">
        <Back to="portals">Switch portal</Back>
        <Card className="auth">
          <Logo />
          <div className="center">
            <span className="eyebrow">
              <Icon size={15} />
              {forgot || reset ? 'Account recovery' : name + ' Portal'}
            </span>
            <h1>
              {forgot
                ? 'Forgot password?'
                : reset
                  ? 'Choose a new password'
                  : name + ' Sign In'}
            </h1>
          </div>
          {forgot && (!data.emailOn || sent) ? (
            <p className="notice">
              {sent
                ? 'If your email matches an account, a recovery link will arrive shortly.'
                : 'Email recovery is off. Ask your SmartCRM administrator to reset your password.'}
            </p>
          ) : (
            <Form
              fields={fields}
              onSave={save}
              submit={forgot ? 'Send reset link' : reset ? 'Reset password' : 'Sign In'}
            />
          )}
          {!forgot && !reset && (
            <a className="text-link" href={'#forgot/' + role}>
              Forgot password?
            </a>
          )}
        </Card>
      </div>
    </main>
  );
}

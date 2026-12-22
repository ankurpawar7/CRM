import { createContext, useContext, useRef, useState, useEffect } from 'react';
import {
  X,
  Search,
  Inbox,
  Eye,
  EyeOff,
  Printer,
  ChevronRight,
  ArrowLeft,
  Download,
  LoaderCircle,
} from 'lucide-react';
export const Context = createContext(null),
  useCRM = () => useContext(Context);
export const go = (path) => {
  location.hash = path;
};
export const rupee = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0);
export const dateLabel = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : '—';
export const total = (rows, field) => rows.reduce((n, x) => n + Number(x[field] || 0), 0);
export const opt = { required: false };
export const choose = (items, label = 'name') => items.map((x) => [x._id, x[label]]);
export const findName = (users, id) => users?.find((u) => u._id === id)?.name || id || 'Unassigned';
export const Logo = ({ to = 'home' }) => (
  <a href={'#' + to} className="logo" aria-label="SmartCRM home">
    <img src="/logo.png" alt="SmartCRM" />
  </a>
);
export const Button = ({ icon: Icon, children, kind = '', className = '', ...props }) => (
  <button type="button" className={['btn', kind, className].join(' ')} {...props}>
    {Icon && <Icon size={17} />}
    {children}
  </button>
);
export const Back = ({ to, children }) => (
  <a href={'#' + to} className="back">
    <ArrowLeft size={16} />
    {children}
  </a>
);
export function Heading({ title, sub, children }) {
  return (
    <header className="heading">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}
export function Card({ title, sub, action, children, className = '' }) {
  return (
    <section className={'card ' + className}>
      {(title || action) && (
        <div className="card-head">
          <div>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Metrics({ items }) {
  return (
    <div className="metrics">
      {items.map(([title, value, Icon, hint], i) => (
        <div key={title} className="card metric">
          <div className="row">
            <span>{title}</span>
            {Icon && (
              <span className={'icon c' + i}>
                <Icon size={19} />
              </span>
            )}
          </div>
          <strong>{value}</strong>
          {hint && <small>{hint}</small>}
        </div>
      ))}
    </div>
  );
}
export function Badge({ children }) {
  const v = String(children),
    color =
      /Approved|Paid|Present|Completed|Delivered|Received|Published|Won|Active|Done|Resolved|In stock|Available/.test(
        v,
      )
        ? 'good'
        : /Cancelled|Rejected|Lost|Urgent|Disabled|Low stock|Out of stock|declined|Refund due/.test(
              v,
            )
          ? 'bad'
          : /Pending|Check bank|High|To do|Open|Placed|Ordered|requested|Break|Due/.test(v)
            ? 'warn'
            : '';
  return <span className={'badge ' + color}>{children}</span>;
}
export function Empty({ text = 'No records yet' }) {
  return (
    <div className="empty">
      <Inbox size={29} />
      {text}
    </div>
  );
}
export const SearchBox = ({ value, set, placeholder = 'Search…' }) => (
  <label className="search">
    <Search size={17} />
    <input
      type="search"
      value={value}
      onChange={(e) => set(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  </label>
);
export function Table({ columns, rows, empty, search, limit = 12 }) {
  const [q, set] = useState(''),
    [index, setIndex] = useState(0);
  const visible = q
    ? rows.filter((x) => JSON.stringify(x).toLowerCase().includes(q.trim().toLowerCase()))
    : rows;
  const page = Math.min(index, Math.max(0, Math.ceil(visible.length / limit) - 1));
  return (
    <>
      {search && (
        <div className="table-search">
          <SearchBox
            value={q}
            set={(v) => {
              set(v);
              setIndex(0);
            }}
            placeholder={search}
          />
        </div>
      )}
      {visible.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map(([label]) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.slice(page * limit, page * limit + limit).map((item, i) => (
                <tr key={item._id || i}>
                  {columns.map(([label, field]) => (
                    <td key={label}>
                      {typeof field === 'function' ? field(item) : item[field] || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty text={q ? 'No matching records' : empty} />
      )}
      {visible.length > limit && (
        <div className="row pager">
          <Button kind="secondary small" disabled={!page} onClick={() => setIndex(page - 1)}>
            Previous
          </Button>
          <small>
            Page {page + 1} of {Math.ceil(visible.length / limit)}
          </small>
          <Button
            kind="secondary small"
            disabled={(page + 1) * limit >= visible.length}
            onClick={() => setIndex(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  );
}
export function Field({ spec, value }) {
  const [name, label, type = 'text', options = {}] = spec;
  const [show, setShow] = useState(false);
  const props = {
    name,
    required: true,
    defaultValue: value ?? options.defaultValue ?? '',
    ...options,
  };
  const secret = type === 'password';
  return (
    <label className={'field ' + (type === 'textarea' || type === 'checkbox' ? 'span' : '')}>
      {type !== 'checkbox' && <span>{label}</span>}
      {Array.isArray(type) ? (
        <select {...props}>
          {!type.some((x) => Array.isArray(x) && x[0] === '') && (
            <option disabled={props.required} value="">
              Select…
            </option>
          )}
          {type.map((o) => {
            const [id, text] = Array.isArray(o) ? o : [o, o];
            return (
              <option key={id} value={id}>
                {text}
              </option>
            );
          })}
        </select>
      ) : type === 'textarea' ? (
        <textarea rows={3} {...props} />
      ) : type === 'checkbox' ? (
        <span className="check">
          <input
            type="checkbox"
            name={name}
            defaultChecked={!!value}
            required={!!options.required}
          />
          {label}
        </span>
      ) : (
        <div className="control">
          <input
            type={secret && show ? 'text' : type}
            {...(type === 'number' ? { min: 0, step: 1 } : {})}
            {...props}
          />
          {secret && (
            <button
              type="button"
              className="eye"
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          )}
        </div>
      )}
    </label>
  );
}
export function Form({
  fields = [],
  initial = {},
  submit = 'Save changes',
  onSave,
  children,
  cols = false,
  cancel,
  danger = false,
}) {
  const [error, setError] = useState(''),
    [pending, setPending] = useState(false);
  async function send(e) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    const form = e.currentTarget,
      values = Object.fromEntries(new FormData(form));
    for (const [k, , type] of fields) {
      if (type === 'number') values[k] = Number(values[k]);
      if (type === 'checkbox') values[k] = values[k] === 'on';
    }
    try {
      await onSave(values, form);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={send} className={'form ' + (cols ? 'form-grid' : '')}>
      {fields.map((spec) => (
        <Field key={spec[0]} spec={spec} value={initial[spec[0]]} />
      ))}
      {children}
      {error && (
        <div role="alert" className="error span">
          {error}
        </div>
      )}
      <div className="actions span form-actions">
        {cancel && (
          <Button kind="secondary" onClick={cancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={pending} kind={danger ? 'danger' : ''}>
          {pending ? (
            <>
              <LoaderCircle size={16} className="spin" />
              Saving…
            </>
          ) : (
            submit
          )}
        </Button>
      </div>
    </form>
  );
}
export function Modal({ children, title, close, large = false }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className={large ? 'large' : ''}
    >
      <div className="row modal-title">
        <h2>{title}</h2>
        <Button kind="plain square" aria-label="Close" icon={X} onClick={close} />
      </div>
      {children}
    </dialog>
  );
}
export function useEditor() {
  const { act, modal, close } = useCRM();
  return (title, path, fields = [], initial = {}, submit = 'Save changes', note = '', opts = {}) =>
    modal(
      title,
      <Form
        fields={fields}
        initial={initial}
        submit={submit}
        cols={fields.length >= 5}
        danger={opts.danger}
        cancel={close}
        onSave={async (body) => {
          await act(path, { ...body, ...opts.extra }, opts.message || 'Changes saved');
          close();
        }}
      >
        {note && <div className="notice span">{note}</div>}
      </Form>,
      fields.length >= 5,
    );
}
export function Action({ path, data = {}, message = 'Changes saved', after, children, ...props }) {
  const { act } = useCRM();
  const [busy, set] = useState(false);
  const [error, err] = useState('');
  return (
    <>
      <Button
        {...props}
        disabled={busy || props.disabled}
        onClick={async () => {
          if (busy) return;
          set(true);
          err('');
          try {
            const result = await act(path, data, message);
            if (after) after(result);
          } catch (e) {
            err(e.message);
          } finally {
            set(false);
          }
        }}
      >
        {children}
      </Button>
      {error && (
        <small role="alert" className="late">
          {error}
        </small>
      )}
    </>
  );
}
export function Print() {
  return (
    <Button icon={Printer} kind="secondary no-print" onClick={() => window.print()}>
      Print / Save PDF
    </Button>
  );
}
export function Export({ rows, name, fields }) {
  function download() {
    const escape = (v) => {
      let t = String(v ?? '');
      if (/^[\s]*[=+@-]/.test(t)) t = "'" + t;
      return '"' + t.replaceAll('"', '""') + '"';
    };
    const text = [fields, ...rows.map((o) => fields.map((f) => o[f]))]
      .map((r) => r.map(escape).join(','))
      .join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <Button kind="secondary no-print" icon={Download} onClick={download} disabled={!rows.length}>
      Export CSV
    </Button>
  );
}
export const More = ({ to, label = 'View all' }) => (
  <a className="more" href={'#' + to}>
    {label}
    <ChevronRight size={15} />
  </a>
);
export function Details({ items }) {
  return (
    <dl>
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

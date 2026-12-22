import { useState } from 'react';
import {
  Users,
  Boxes,
  IndianRupee,
  TrendingUp,
  CalendarDays,
  Plus,
  PackageCheck,
  ShoppingBag,
  ArrowUpRight,
  Columns3,
  List,
  Clock,
  Landmark,
  Undo2,
  Truck,
  ReceiptText,
} from 'lucide-react';
import { stages, day, pictures, time } from '../shared';
import {
  Button,
  Action,
  Heading,
  Card,
  Metrics,
  Table,
  Badge,
  Form,
  Details,
  dateLabel,
  useCRM,
  useEditor,
  opt,
  choose,
  findName,
  More,
  total,
  rupee,
  Export,
  Print,
  SearchBox,
} from './ui';
import { OrderTable, photo } from './orders';
const openLead = (l) => !['Won', 'Lost'].includes(l.stage);
const paid = (rows) => rows.filter((o) => o.payment === 'Paid');
const optDate = ['due', 'Follow-up date', 'date', opt];
const notes = ['notes', 'Notes', 'textarea', opt];
const stage = ['stage', 'Stage', stages];
function useLead() {
  const { data } = useCRM(),
    edit = useEditor();
  return (l) => {
    const admin = data.user.role === 'admin';
    const people = admin
      ? data.users.filter((u) => u.role === 'employee' && (u.active || u._id === l?.userId))
      : [];
    const fields = admin
      ? [
          ['company', 'Company or lead'],
          ['value', 'Deal value (₹)', 'number'],
          ['contact', 'Contact details', 'text', opt],
          ['userId', 'Owner', [['', 'Unassigned'], ...choose(people)], opt],
          stage,
          optDate,
          notes,
        ]
      : [stage, optDate, notes];
    edit(
      l ? 'Update lead' : 'Add a lead',
      l ? '/leads/' + l._id + (admin ? '' : '/progress') : '/leads',
      fields,
      l || { stage: stages[0] },
      'Save lead',
    );
  };
}
export function Admin() {
  const { data } = useCRM(),
    add = useLead();
  const { leads, orders, users, products, shifts, leaves, tickets } = data,
    active = leads.filter(openLead),
    low = products.filter((p) => p.active && p.stock <= 6),
    pending = leaves.filter((l) => l.status === 'Pending'),
    staff = users.filter((u) => u.role === 'employee' && u.active);
  const max = Math.max(
    1,
    ...stages.map((s) =>
      total(
        leads.filter((l) => l.stage === s),
        'value',
      ),
    ),
  );
  return (
    <>
      <Heading title="Admin Command Center" sub={dateLabel(day()) + ' · ' + data.company.name}>
        <Export
          rows={orders}
          name="orders"
          fields={['_id', 'name', 'total', 'status', 'payment', 'method', 'created']}
        />
        <Button icon={Plus} onClick={() => add()}>
          Add Lead
        </Button>
      </Heading>
      <Metrics
        items={[
          [
            'Collected revenue',
            rupee(total(paid(orders), 'total')),
            IndianRupee,
            paid(orders).length + ' paid orders',
          ],
          [
            'Active pipeline',
            rupee(total(active, 'value')),
            TrendingUp,
            active.length + ' open deals',
          ],
          [
            'Staff attendance',
            shifts.filter((s) => s.date === day()).length + ' / ' + staff.length,
            Users,
            'Clocked in today',
          ],
          ['Pending leave', pending.length, CalendarDays, 'Awaiting your decision'],
        ]}
      />
      <div className="two ratio">
        <Card
          title="Sales pipeline"
          sub="Deal value by stage"
          action={<More to="leads" label="View pipeline" />}
        >
          <div className="bars">
            {stages.map((s, i) => {
              const group = leads.filter((l) => l.stage === s);
              return (
                <a key={s} href="#leads">
                  <span>{s}</span>
                  <div>
                    <i
                      className={'bar b' + i}
                      style={{ width: (100 * total(group, 'value')) / max + '%' }}
                    />
                  </div>
                  <strong>{rupee(total(group, 'value'))}</strong>
                </a>
              );
            })}
          </div>
        </Card>
        <Card title="Needs attention">
          {[
            [
              'Warehouse alerts',
              low.length + (low.length === 1 ? ' product' : ' products') + ' low on stock',
              'inventory',
              Boxes,
            ],
            [
              'Support tickets',
              tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length +
                ' unresolved',
              'tickets',
              ReceiptText,
            ],
            [
              'Order queue',
              orders.filter((o) => o.status === 'Placed').length + ' to review',
              'orders',
              ShoppingBag,
            ],
            [
              'Customer reviews',
              data.reviews.filter((r) => r.status === 'Pending').length + ' awaiting moderation',
              'reviews',
              Clock,
            ],
          ].map(([name, desc, to, Icon], i) => (
            <a href={'#' + to} key={name} className="list-item">
              <span className={'icon c' + i}>
                <Icon size={18} />
              </span>
              <div>
                <b>{name}</b>
                <small>{desc}</small>
              </div>
              <ArrowUpRight size={17} />
            </a>
          ))}
        </Card>
      </div>
      <Card title="Recent customer orders" action={<More to="orders" />}>
        <OrderTable rows={orders.slice(0, 5)} />
      </Card>
    </>
  );
}
export function Leads() {
  const { data } = useCRM(),
    admin = data.user.role === 'admin',
    edit = useEditor(),
    open = useLead(),
    [board, setBoard] = useState(true),
    [query, search] = useState('');
  const leads = data.leads.filter((l) =>
    [l.company, l.contact, l.stage, l.notes].join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  const controls = (l) => (
    <div className="actions">
      <Button kind="small secondary" onClick={() => open(l)}>
        Edit
      </Button>
      {admin && (
        <Button
          kind="small outline-red"
          onClick={() =>
            edit(
              'Delete lead',
              '/leads/' + l._id + '/delete',
              [],
              {},
              'Delete',
              'Remove ' + l.company + ' from the pipeline?',
              { danger: true },
            )
          }
        >
          Delete
        </Button>
      )}
    </div>
  );
  return (
    <>
      <Heading
        title={admin ? 'CRM & Sales Pipeline' : 'My Sales Leads'}
        sub={
          leads.length +
          ' leads · ' +
          rupee(total(leads.filter(openLead), 'value')) +
          ' in open deals'
        }
      >
        <Button kind="secondary" icon={board ? List : Columns3} onClick={() => setBoard(!board)}>
          {board ? 'Table view' : 'Board view'}
        </Button>
        {admin && (
          <Button icon={Plus} onClick={() => open()}>
            Add Lead
          </Button>
        )}
      </Heading>
      <SearchBox value={query} set={search} placeholder="Search leads" />
      {board ? (
        <div className="board">
          {stages.map((s, i) => {
            const group = leads.filter((l) => l.stage === s);
            return (
              <div className={'lane lane' + i} key={s}>
                <div className="row">
                  <h3>{s}</h3>
                  <Badge>{group.length}</Badge>
                </div>
                {group.map((l) => (
                  <div key={l._id} className="card deal">
                    <strong>{l.company}</strong>
                    <h3>{rupee(l.value)}</h3>
                    <small>{l.contact}</small>
                    {admin && <small>{findName(data.users, l.userId)}</small>}
                    {l.due && <small>Follow up · {dateLabel(l.due)}</small>}
                    {controls(l)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <Table
            rows={leads}
            columns={[
              [
                'Account',
                (l) => (
                  <>
                    <b>{l.company}</b>
                    <small>{l.contact}</small>
                  </>
                ),
              ],
              ['Stage', (l) => <Badge>{l.stage}</Badge>],
              ['Deal value', (l) => rupee(l.value)],
              ...(admin ? [['Owner', (l) => findName(data.users, l.userId)]] : []),
              ['Follow-up', (l) => dateLabel(l.due)],
              ['Actions', controls],
            ]}
          />
        </Card>
      )}
      {admin && (
        <Card title="Customer directory">
          <Table
            search="Search customers"
            rows={data.users.filter((u) => u.role === 'customer')}
            columns={[
              ['Name', 'name'],
              ['Email', 'email'],
              ['Phone', 'phone'],
              ['Orders', (u) => data.orders.filter((o) => o.userId === u._id).length],
              ['Account', (u) => <Badge>{u.active ? 'Active' : 'Disabled'}</Badge>],
              ['Access', (u) => <Access user={u} />],
            ]}
          />
        </Card>
      )}
    </>
  );
}
export function Access({ user }) {
  const edit = useEditor(),
    label = user.active ? 'Disable' : 'Restore';
  return (
    <Button
      kind="secondary small"
      onClick={() =>
        edit(
          label + ' access',
          '/users/' + user._id + '/access',
          [],
          {},
          label,
          label + ' access for ' + user.name + '?',
          { extra: { active: !user.active }, danger: user.active },
        )
      }
    >
      {label}
    </Button>
  );
}
const stockFields = [
  ['name', 'Product name'],
  ['sku', 'SKU'],
  ['category', 'Category'],
  ['warehouse', 'Warehouse'],
  ['price', 'Selling price (₹)', 'number', { min: 1 }],
  ['mrp', 'MRP (₹)', 'number'],
  ['stock', 'Units in stock', 'number'],
  ['picture', 'Default photo', pictures],
  ['description', 'Details', 'textarea'],
];
const supplierFields = [
  ['name', 'Supplier name'],
  ['contact', 'Contact details'],
  ['address', 'Address', 'textarea', opt],
];
export function Inventory() {
  const {
      data: { products, suppliers, purchases },
      modal,
    } = useCRM(),
    edit = useEditor();
  const po = (p) =>
    edit(
      'Create purchase order',
      '/purchases',
      [
        ['supplierId', 'Supplier', choose(suppliers)],
        ['productId', 'Product', choose(products)],
        ['qty', 'Units', 'number', { min: 1 }],
        ['unitCost', 'Cost per unit (₹)', 'number', { min: 1 }],
      ],
      { productId: p?._id },
      'Create order',
    );
  return (
    <>
      <Heading
        title="Inventory & Suppliers"
        sub="Track stock, update the store and receive purchase orders."
      >
        <Button
          kind="secondary"
          icon={Truck}
          disabled={!products.length || !suppliers.length}
          onClick={() => po()}
        >
          Purchase Order
        </Button>
        <Button
          icon={Plus}
          onClick={() =>
            edit('New product', '/products', stockFields, { picture: 'office' }, 'Add product')
          }
        >
          Add Product
        </Button>
      </Heading>
      <Metrics
        items={[
          ['Listed products', products.filter((p) => p.active).length, ShoppingBag],
          ['Low stock', products.filter((p) => p.active && p.stock <= 6).length, Boxes],
          ['Suppliers', suppliers.length, Truck],
          ['Open purchases', purchases.filter((p) => p.status === 'Ordered').length, PackageCheck],
        ]}
      />
      <Card
        title="Warehouse inventory"
        sub="Select a photo to upload your own product image."
        action={
          <Export
            rows={products}
            name="inventory"
            fields={['sku', 'name', 'warehouse', 'price', 'stock', 'active']}
          />
        }
      >
        <Table
          search="Search products or SKU"
          rows={products}
          columns={[
            [
              'Photo',
              (p) => (
                <button
                  className="thumb"
                  title="Change product photo"
                  aria-label={'Change photo for ' + p.name}
                  onClick={() => modal('Product photo', <Upload p={p} />)}
                >
                  <img alt="" src={photo(p)} />
                  Change
                </button>
              ),
            ],
            [
              'Product',
              (p) => (
                <>
                  <b>{p.name}</b>
                  <small>{p.sku}</small>
                </>
              ),
            ],
            ['Warehouse', 'warehouse'],
            ['Price', (p) => rupee(p.price)],
            ['Stock', (p) => <b>{p.stock}</b>],
            [
              'Status',
              (p) => (
                <Badge>
                  {!p.active
                    ? 'Archived'
                    : !p.stock
                      ? 'Out of stock'
                      : p.stock <= 6
                        ? 'Low stock'
                        : 'In stock'}
                </Badge>
              ),
            ],
            [
              'Actions',
              (p) => (
                <div className="actions">
                  <Button
                    kind="secondary small"
                    onClick={() => edit('Edit product', '/products/' + p._id, stockFields, p)}
                  >
                    Edit
                  </Button>
                  <Button kind="secondary small" disabled={!suppliers.length} onClick={() => po(p)}>
                    Reorder
                  </Button>
                  <Action
                    kind="plain small"
                    path={'/products/' + p._id + '/access'}
                    data={{ active: !p.active }}
                  >
                    {p.active ? 'Archive' : 'List'}
                  </Action>
                </div>
              ),
            ],
          ]}
        />
      </Card>
      <Card
        title="Suppliers"
        action={
          <Button
            icon={Plus}
            kind="secondary small"
            onClick={() => edit('Add supplier', '/suppliers', supplierFields)}
          >
            Add Supplier
          </Button>
        }
      >
        <Table
          rows={suppliers}
          columns={[
            ['Supplier', 'name'],
            ['Contact', 'contact'],
            ['Address', 'address'],
            [
              'Action',
              (s) => (
                <Button
                  kind="secondary small"
                  onClick={() => edit('Edit supplier', '/suppliers/' + s._id, supplierFields, s)}
                >
                  Edit
                </Button>
              ),
            ],
          ]}
        />
      </Card>
      <Card title="Purchase orders" sub="Receiving an order adds its units to warehouse stock.">
        <Table
          rows={purchases}
          columns={[
            ['Order', '_id'],
            ['Supplier', 'supplier'],
            ['Product', 'item'],
            ['Units', 'qty'],
            ['Cost', (p) => rupee(p.total)],
            ['Status', (p) => <Badge>{p.status}</Badge>],
            [
              'Actions',
              (p) =>
                p.status === 'Ordered' && (
                  <div className="actions">
                    {['Receive', 'Cancel'].map((action) => (
                      <Button
                        key={action}
                        kind="small secondary"
                        onClick={() =>
                          edit(
                            action + ' order',
                            '/purchases/' + p._id,
                            [],
                            {},
                            action,
                            action + ' ' + p.qty + ' × ' + p.item + '?',
                            { extra: { action } },
                          )
                        }
                      >
                        {action}
                      </Button>
                    ))}
                  </div>
                ),
            ],
          ]}
        />
      </Card>
    </>
  );
}
export function Payments() {
  const { data } = useCRM(),
    [filter, set] = useState('');
  const rows = data.orders.filter((o) => !filter || day(o.created).startsWith(filter));
  return (
    <>
      <Heading title="Payments & Reports" sub="Payments are grouped by the order creation date.">
        <input
          aria-label="Order month"
          type="month"
          value={filter}
          onChange={(e) => set(e.target.value)}
        />
        {filter && (
          <Button kind="secondary" onClick={() => set('')}>
            All dates
          </Button>
        )}
        <Print />
        <Export
          rows={rows}
          name="payments"
          fields={[
            '_id',
            'created',
            'name',
            'method',
            'total',
            'status',
            'payment',
            'bankRef',
            'linkId',
            'verifiedBy',
            'paidAt',
            'refundRef',
          ]}
        />
      </Heading>
      <Metrics
        items={[
          ['Collected', rupee(total(paid(rows), 'total')), Landmark],
          [
            'Pending',
            rupee(
              total(
                rows.filter((o) => o.payment === 'Pending'),
                'total',
              ),
            ),
            Clock,
          ],
          [
            'Refund due',
            rupee(
              total(
                rows.filter((o) => o.payment === 'Refund due'),
                'total',
              ),
            ),
            Undo2,
          ],
          [
            'Refunded',
            rupee(
              total(
                rows.filter((o) => o.payment === 'Refunded'),
                'total',
              ),
            ),
            IndianRupee,
          ],
        ]}
      />
      <Card
        title="Payment ledger"
        sub="Open an order to check payments and record settlements or refunds."
      >
        <OrderTable rows={rows} />
      </Card>
    </>
  );
}
export function Company() {
  const { data, act } = useCRM();
  return (
    <>
      <Heading title="Company Settings" sub="Company details are copied to new orders." />
      <div className="two">
        <Card title="Business information">
          <Form
            fields={[
              ['name', 'Company name'],
              ['gst', 'GSTIN', 'text', opt],
              ['address', 'Business address', 'textarea', opt],
              ['upi', 'Merchant UPI ID', 'text', opt],
            ]}
            initial={data.company}
            onSave={(v) => act('/settings', v, 'Settings saved')}
          />
        </Card>
        <Card title="Connections">
          <Details
            items={[
              ['Manual UPI', data.company.upi ? 'Enabled' : 'Add a UPI ID'],
              [
                'Razorpay',
                data.gatewayOn ? (data.gatewayTest ? 'Test mode' : 'Configured') : 'Off',
              ],
              ['Email recovery', data.emailOn ? 'Configured' : 'Off'],
            ]}
          />
          <p className="notice">
            Check your bank statement before recording a UPI settlement. Payment references entered
            by customers do not confirm payment.
          </p>
        </Card>
      </div>
      <Card title="Recent activity">
        <Table
          rows={data.audit}
          search="Search activity"
          columns={[
            ['Time', (a) => dateLabel(a.created) + ' · ' + time(a.created)],
            ['User', 'actor'],
            ['Action', 'action'],
            ['Reference', 'ref'],
          ]}
        />
      </Card>
    </>
  );
}

function Upload({ p }) {
  const { act, close } = useCRM();
  const path = '/products/' + p._id + '/photo';
  async function send({ file }) {
    if (!file.size || file.size > 2097152) throw new Error('Choose an image up to 2 MB.');
    const image = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('Cannot open file.'));
      r.readAsDataURL(file);
    });
    await act(path, { image }, 'Photo saved');
    close();
  }
  return (
    <div className="stack">
      <img className="photo-preview" src={photo(p)} alt={p.name} />
      <Form onSave={send} submit="Upload photo" cancel={close}>
        <label className="field">
          Select JPEG, WebP or PNG up to 2 MB
          <input name="file" type="file" accept="image/png,image/jpeg,image/webp" required />
        </label>
      </Form>
      {p.photo && (
        <Action path={path} data={{ image: '' }} kind="plain" after={close}>
          Restore default photo
        </Action>
      )}
    </div>
  );
}

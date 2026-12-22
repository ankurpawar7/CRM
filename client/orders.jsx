import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  ShoppingBag,
  PackageCheck,
  Truck,
  CreditCard,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { methods } from '../shared';
import { API_URL } from './config';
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
  Empty,
  dateLabel,
  useCRM,
  useEditor,
  More,
  rupee,
  Export,
  Print,
  Back,
} from './ui';
export const photo = (p) =>
  p.photo ? API_URL + '/api/photos/' + p._id + '?v=' + p.photo : '/products/' + p.picture + '.jpg';
function UPI({ order: o }) {
  const [qr, set] = useState(null),
    { act } = useCRM();
  const uri =
    'upi://pay?' +
    new URLSearchParams({
      pa: o.company.upi,
      pn: o.company.name,
      am: o.total.toFixed(2),
      cu: 'INR',
      tn: o._id,
    })
      .toString()
      .replaceAll('+', '%20');
  useEffect(() => {
    QRCode.toDataURL(uri, { width: 220, margin: 2 })
      .then(set)
      .catch(() => set(null));
  }, [uri]);
  return (
    <div className="notice stack">
      <strong>UPI payment · {rupee(o.total)}</strong>
      {qr && <img className="qr" src={qr} alt="UPI payment QR" />}
      <p>
        Pay {o.company.name} at <b>{o.company.upi}</b>. Check the merchant and amount in your UPI
        app. If you have paid, share the reference below and wait for the bank check.
      </p>
      <Form
        initial={o}
        fields={[['reference', 'UPI reference', 'text', { minLength: 6, maxLength: 45 }]]}
        onSave={(b) => act('/orders/' + o._id + '/reference', b, 'Reference sent for review')}
        submit={o.reference ? 'Update reference' : 'Send reference'}
      />
    </div>
  );
}
function OrderView({ id }) {
  const { data } = useCRM(),
    edit = useEditor(),
    o = data.orders.find((o) => o._id === id),
    admin = data.user.role === 'admin';
  if (!o) return <Empty text="Order not found" />;
  const url = '/orders/' + id,
    paid = o.payment === 'Paid',
    cash = o.method === methods[0],
    pending = o.payment === 'Pending',
    placed = o.status === 'Placed';
  function status(next, label = next) {
    return (
      <Button
        kind={next === 'Cancelled' ? 'outline-red' : 'secondary'}
        onClick={() =>
          edit(
            label,
            url + '/status',
            [],
            {},
            label,
            'Update ' + id + ' to ' + next.toLowerCase() + '?',
            { extra: { status: next }, danger: next === 'Cancelled' },
          )
        }
      >
        {label}
      </Button>
    );
  }
  const next = { Placed: 'Packed', Packed: 'Shipped', Shipped: 'Delivered' }[o.status];
  return (
    <div className="stack print-doc">
      <div className="row">
        <div>
          <h2>{o.company?.name}</h2>
          <small>
            {o.company?.address} {o.company?.gst}
          </small>
        </div>
        <Badge>{o.status}</Badge>
      </div>
      <div>
        <b>
          {paid ? 'Invoice' : 'Order summary'} · {id}
        </b>
        <small>{dateLabel(o.created)}</small>
      </div>
      <div>
        <strong>{o.name}</strong>
        <p>
          {o.address} · {o.phone}
        </p>
        <small>{o.gst && 'GSTIN ' + o.gst}</small>
      </div>
      <Table
        rows={o.items}
        limit={60}
        columns={[
          ['Product', 'name'],
          ['Qty', 'qty'],
          ['Unit', (i) => rupee(i.price)],
          ['Amount', (i) => rupee(i.price * i.qty)],
        ]}
      />
      <Details
        items={[
          ['Total', <b>{rupee(o.total)}</b>],
          ['Payment', <Badge>{o.payment}</Badge>],
          ['Method', o.method],
          ...(o.reference ? [['Customer reference', o.reference]] : []),
          ...(o.refundRef ? [['Refund reference', o.refundRef]] : []),
          ...(admin && o.bankRef ? [['Bank record', o.bankRef]] : []),
        ]}
      />
      <div className="stack no-print">
        {!admin && o.method === 'UPI' && placed && pending && <UPI order={o} />}
        {o.method === 'Razorpay' && placed && pending && (
          <div className="notice stack">
            {data.gatewayTest && <b>Test payment · Test credentials only</b>}
            <div className="actions">
              {!admin && (
                <Action
                  icon={ExternalLink}
                  path={url + '/link'}
                  message=""
                  after={(r) => location.assign(r.url)}
                >
                  Open Razorpay
                </Action>
              )}
              {o.linkId && (
                <Action
                  icon={RefreshCw}
                  kind="secondary"
                  path={url + '/check'}
                  message="Payment confirmed"
                >
                  Check Payment
                </Action>
              )}
            </div>
          </div>
        )}
        <div className="actions">
          {admin &&
            pending &&
            ((cash && o.status === 'Delivered') || (o.method === 'UPI' && placed)) && (
              <Button
                onClick={() =>
                  edit(
                    'Record payment',
                    url + '/settle',
                    [['bankRef', cash ? 'Delivery receipt number' : 'Verified bank reference']],
                    {},
                    'Confirm receipt',
                    'Only proceed after independently confirming receipt of ' +
                      rupee(o.total) +
                      '.',
                  )
                }
              >
                Record Payment
              </Button>
            )}
          {admin && next && (paid || cash) && (
            <Button
              onClick={() =>
                edit(
                  'Update fulfillment',
                  url + '/status',
                  [],
                  {},
                  'Confirm',
                  'Mark order as ' + next.toLowerCase() + '?',
                  { extra: { status: next } },
                )
              }
            >
              Mark {next}
            </Button>
          )}
          {['Placed', 'Packed'].includes(o.status) && status('Cancelled', 'Cancel Order')}
          {o.status === 'Delivered' && paid && status('Return requested', 'Request Return')}
          {admin && o.status === 'Return requested' && (
            <>
              {status('Returned', 'Confirm goods received')}
              {status('Return declined', 'Decline return')}
            </>
          )}
          {admin && o.payment === 'Refund due' && (
            <Button
              onClick={() =>
                edit(
                  'Record refund',
                  url + '/refund',
                  [['refundRef', 'Refund reference']],
                  {},
                  'Record refund',
                  'Issue the refund outside SmartCRM first. This records the refund only.',
                )
              }
            >
              Record Refund
            </Button>
          )}
          {admin && o.payment === 'Check bank' && (
            <>
              {[true, false].map((received) => (
                <Button
                  key={String(received)}
                  onClick={() =>
                    edit(
                      'Confirm bank check',
                      url + '/reconcile',
                      [],
                      {},
                      'Confirm',
                      received
                        ? 'Payment received. A refund is due.'
                        : 'No funds received for this cancelled order.',
                      { extra: { received } },
                    )
                  }
                >
                  {received ? 'Funds received' : 'No payment'}
                </Button>
              ))}
            </>
          )}
          <Print />
        </div>
        {!admin && <More to="tickets" label="Get order support" />}
      </div>
    </div>
  );
}
export function OrderTable({ rows }) {
  const { data, modal } = useCRM(),
    admin = data.user.role === 'admin';
  return (
    <Table
      rows={rows}
      search={rows.length > 5 ? 'Search orders' : null}
      empty="No orders yet"
      columns={[
        [
          'Order',
          (o) => (
            <>
              <b>{o._id}</b>
              <small>{dateLabel(o.created)}</small>
            </>
          ),
        ],
        ...(admin ? [['Customer', 'name']] : []),
        ['Method', 'method'],
        ['Amount', (o) => rupee(o.total)],
        ['Payment', (o) => <Badge>{o.payment}</Badge>],
        ['Status', (o) => <Badge>{o.status}</Badge>],
        [
          'Action',
          (o) => (
            <Button
              kind="secondary small"
              onClick={() => modal('Order details', <OrderView id={o._id} />, true)}
            >
              View
            </Button>
          ),
        ],
      ]}
    />
  );
}
export function Orders({ param }) {
  const { data, modal } = useCRM(),
    admin = data.user.role === 'admin',
    rows = data.orders;
  useEffect(() => {
    if (param && rows.some((o) => o._id === param))
      modal('Order details', <OrderView id={param} />, true);
  }, [param]);
  return (
    <>
      <Heading
        title={admin ? 'Customer Orders' : 'My Orders'}
        sub="Open an order for payment, delivery tracking and invoice details."
      >
        {admin ? (
          <Export
            rows={rows}
            name="orders"
            fields={['_id', 'created', 'name', 'total', 'payment', 'status']}
          />
        ) : (
          <Back to="dashboard">Back to Store</Back>
        )}
      </Heading>
      <Metrics
        items={[
          ['Total orders', rows.length, ShoppingBag],
          ['In transit', rows.filter((o) => o.status === 'Shipped').length, Truck],
          ['Delivered', rows.filter((o) => o.status === 'Delivered').length, PackageCheck],
          ['Awaiting payment', rows.filter((o) => o.payment === 'Pending').length, CreditCard],
        ]}
      />
      <Card title="Order history">
        <OrderTable rows={rows} />
      </Card>
    </>
  );
}

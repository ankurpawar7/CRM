import { useState } from 'react';
import { MessageCircle, TicketCheck, Star, Clock, CheckCheck, Plus } from 'lucide-react';
import { priorities, ticketStates, ticketTypes } from '../shared';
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
  opt,
  choose,
} from './ui';
export function Tickets() {
  const { data, act, modal, close } = useCRM(),
    admin = data.user.role === 'admin',
    rows = data.tickets;
  function create() {
    modal(
      'Raise a support ticket',
      <Form
        fields={[
          ['category', 'Issue category', ticketTypes],
          ['priority', 'Priority', priorities],
          ['subject', 'Subject'],
          ['description', 'Description', 'textarea'],
        ]}
        initial={{ priority: 'Normal' }}
        submit="Send ticket"
        cancel={close}
        onSave={async (body) => {
          const r = await act('/tickets', body, 'Ticket sent');
          modal(
            'Ticket submitted',
            <p>
              Your ticket ID is <b>{r.id}</b>. You can track it under Support Tickets.
            </p>,
          );
        }}
      />,
    );
  }
  const info = (t) => (
    <div className="stack">
      <div>
        <h3>{t.subject}</h3>
        <p className="copy">{t.description}</p>
      </div>
      <Details
        items={[
          ['Raised by', t.name + ' · ' + t.role],
          ['Category', t.category],
          ['Opened', dateLabel(t.created)],
          ['Status', <Badge>{t.status}</Badge>],
          ['Assigned to', t.assignee || 'Support team'],
        ]}
      />
      {t.resolution && <div className="notice copy">{t.resolution}</div>}
    </div>
  );
  function view(t) {
    if (!admin) return modal(t._id, info(t));
    modal(
      t._id,
      <div className="stack">
        {info(t)}
        <Form
          fields={[
            ['status', 'Status', ticketStates],
            ['priority', 'Priority', priorities],
            ['assignee', 'Assigned to', 'text', opt],
            ['resolution', 'Reply or resolution', 'textarea', opt],
          ]}
          initial={t}
          cancel={close}
          submit="Update ticket"
          onSave={async (b) => {
            await act('/tickets/' + t._id, b, 'Ticket updated');
            close();
          }}
        />
      </div>,
    );
  }
  return (
    <>
      <Heading
        title="Support Tickets"
        sub={
          admin
            ? 'Review requests from customers and employees.'
            : 'Track your requests and replies from the support team.'
        }
      >
        {!admin && (
          <Button icon={Plus} onClick={create}>
            Raise a Ticket
          </Button>
        )}
      </Heading>
      <Metrics
        items={ticketStates.map((s, i) => [
          s,
          rows.filter((t) => t.status === s).length,
          [MessageCircle, Clock, TicketCheck, CheckCheck][i],
        ])}
      />
      <Card title={admin ? 'Ticket queue' : 'My tickets'}>
        <Table
          search="Search tickets"
          rows={rows}
          columns={[
            [
              'Ticket',
              (t) => (
                <>
                  <b>{t.subject}</b>
                  <small>{t._id}</small>
                </>
              ),
            ],
            ...(admin ? [['Raised by', 'name']] : []),
            ['Category', 'category'],
            ['Priority', (t) => <Badge>{t.priority}</Badge>],
            ['Status', (t) => <Badge>{t.status}</Badge>],
            ['Updated', (t) => dateLabel(t.updated || t.created)],
            [
              'Action',
              (t) => (
                <Button kind="secondary small" onClick={() => view(t)}>
                  View
                </Button>
              ),
            ],
          ]}
        />
      </Card>
    </>
  );
}
function ReviewForm() {
  const { act, close, data } = useCRM(),
    [rating, rate] = useState(5);
  return (
    <Form
      fields={[
        ['title', 'Review title'],
        [
          'order',
          'Order (optional)',
          [['', 'General experience'], ...choose(data.orders, '_id')],
          opt,
        ],
        ['review', 'Your review', 'textarea'],
      ]}
      onSave={async (b) => {
        await act('/reviews', { ...b, rating }, 'Review sent for approval');
        close();
      }}
      cancel={close}
      submit="Submit review"
    >
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => rate(n)} type="button" aria-label={n + ' stars'}>
            <Star size={25} fill={rating >= n ? 'currentColor' : 'none'} />
          </button>
        ))}{' '}
        {rating} / 5
      </div>
    </Form>
  );
}
export function Reviews() {
  const { data, modal, requireAuth } = useCRM(),
    user = data.user,
    admin = user?.role === 'admin',
    rows = data.reviews,
    published = rows.filter((r) => r.status === 'Published');
  return (
    <>
      <Heading title="Customer Reviews" sub="Ratings and feedback from the SmartCRM store.">
        {!admin && (
          <Button
            icon={Star}
            onClick={() =>
              !user && requireAuth
                ? requireAuth('reviews', 'login', 'Sign in to write a review.')
                : modal('Share your experience', <ReviewForm />)
            }
          >
            Write a Review
          </Button>
        )}
      </Heading>
      <Metrics
        items={[
          [
            'Average rating',
            published.length
              ? (published.reduce((n, r) => n + r.rating, 0) / published.length).toFixed(1) + ' / 5'
              : '—',
            Star,
          ],
          ['Published', published.length, CheckCheck],
          ...(user
            ? [
                [
                  admin ? 'Awaiting moderation' : 'My pending reviews',
                  rows.filter((r) => r.status === 'Pending').length,
                  Clock,
                ],
              ]
            : []),
        ]}
      />
      <Card title={admin ? 'Review moderation' : 'Recent reviews'}>
        {!rows.length && <Empty text="No reviews yet" />}
        <div className="list">
          {rows.map((r) => (
            <div key={r._id} className="review">
              <div className="row">
                <div className="stars">
                  {'★'.repeat(r.rating)}
                  {'☆'.repeat(5 - r.rating)}
                </div>
                <Badge>{r.status}</Badge>
              </div>
              <h3>{r.title}</h3>
              <p className="copy">{r.review}</p>
              <small>
                {r.name} · {dateLabel(r.created)}{' '}
                {(admin || (user && r.userId === user._id)) && r.order ? ' · ' + r.order : ''}
              </small>
              {admin && (
                <div className="actions">
                  {['Published', 'Rejected']
                    .filter((s) => s !== r.status)
                    .map((status) => (
                      <Action
                        key={status}
                        kind={status === 'Published' ? 'small' : 'outline-red small'}
                        path={'/reviews/' + r._id}
                        data={{ status }}
                      >
                        {status === 'Published' ? 'Publish' : 'Reject'}
                      </Action>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
export function Profile() {
  const { data, act } = useCRM(),
    u = data.user;
  return (
    <>
      <Heading title="My Profile" sub={u.email + ' · ' + u._id} />
      <div className="two">
        <Card
          title="Personal details"
          sub={u.department ? u.department + ' · ' + u.shift + ' IST' : null}
        >
          <Form
            initial={u}
            fields={[
              ['name', 'Full name'],
              ['phone', 'Phone', 'tel', opt],
              ['address', 'Address', 'textarea', opt],
              ...(u.role === 'customer' ? [['gst', 'GSTIN (optional)', 'text', opt]] : []),
            ]}
            onSave={(b) => act('/account/profile', b, 'Profile updated')}
          />
        </Card>
        <Card title="Change password" sub="Changing your password signs you out of other devices.">
          <Form
            fields={[
              ['current', 'Current password', 'password', { autoComplete: 'current-password' }],
              [
                'password',
                'New password',
                'password',
                {
                  autoComplete: 'new-password',
                  minLength: 10,
                  placeholder: 'At least 10 characters',
                },
              ],
            ]}
            submit="Update password"
            onSave={async (b, f) => {
              await act('/account/password', b, 'Password updated');
              f.reset();
            }}
          />
        </Card>
      </div>
    </>
  );
}

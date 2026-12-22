import { useState, useEffect } from 'react';
import {
  Plus,
  ClipboardList,
  Clock,
  CalendarDays,
  IndianRupee,
  Pause,
  Play,
  Square,
  FileText,
  CheckCircle2,
  Hourglass,
  UserCheck,
} from 'lucide-react';
import { day, month, hours, time, taskStates, balances, leaveTypes } from '../shared';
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
  opt,
  findName,
  More,
  total,
  rupee,
  Export,
  Print,
  Logo,
} from './ui';
import { Access } from './admin';
const staffList = (users) => users?.filter((u) => u.role === 'employee' && u.active) || [];
const employeeField = (users) => [
  'userId',
  'Employee',
  staffList(users).map((u) => [u._id, u.name + ' · ' + u._id]),
];
const clockText = (h) =>
  [Math.floor(h), Math.floor(h * 60) % 60, Math.floor(h * 3600) % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
function ClockPanel() {
  const {
      data: { user, shifts },
    } = useCRM(),
    [now, set] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const current = shifts.find((s) => s.open) || shifts.find((s) => s.date === day());
  const action = (kind, label, Icon, secondary) => (
    <Action
      path="/shifts"
      data={{ action: kind }}
      message={label + ' recorded'}
      icon={Icon}
      kind={secondary ? 'secondary' : ''}
    >
      {label}
    </Action>
  );
  return (
    <div className="clock-panel">
      <div>
        <small>
          {dateLabel(day())} · {user.shift} IST
        </small>
        <h2>{clockText(current ? hours(current, now) : 0)}</h2>
        <span>
          {!current
            ? 'Ready to start your shift'
            : current.end
              ? 'Clocked out at ' + time(current.end)
              : current.paused
                ? 'On break since ' + time(current.paused)
                : 'Clocked in at ' + time(current.start)}
        </span>
      </div>
      <div className="actions">
        {!current ? (
          action('in', 'Clock In', Play)
        ) : current.open ? (
          <>
            {current.paused
              ? action('resume', 'End Break', Play, true)
              : action('pause', 'Start Break', Pause, true)}
            {action('out', 'Clock Out', Square)}
          </>
        ) : (
          <Badge>Shift complete</Badge>
        )}
      </div>
    </div>
  );
}
export function Staff() {
  const { data: d } = useCRM(),
    balance = balances(d.leaves),
    salary = d.payslips.slice().sort((a, b) => b.month.localeCompare(a.month))[0],
    pending = d.tasks.filter((t) => t.status !== 'Done');
  return (
    <>
      <Heading
        title={'Welcome, ' + d.user.name.split(' ')[0]}
        sub={d.user.department + ' · ' + d.user._id}
      />
      <ClockPanel />
      <Metrics
        items={[
          [
            'Hours this month',
            d.shifts
              .filter((s) => s.date.startsWith(month()))
              .reduce((n, s) => n + hours(s), 0)
              .toFixed(1) + ' h',
            Clock,
          ],
          ['Leave available', total(balance, 'available') + ' days', CalendarDays],
          ['Active tasks', pending.length, ClipboardList],
          ['Latest net salary', salary ? rupee(salary.net) : '—', IndianRupee, salary?.month],
        ]}
      />
      <div className="two">
        <Card title="Assigned tasks" action={<More to="tasks" />}>
          {!pending.length && <Empty text="No outstanding tasks" />}
          {pending.slice(0, 5).map((t) => (
            <a href="#tasks" className="list-item" key={t._id}>
              <div>
                <strong>{t.title}</strong>
                <small>Due {dateLabel(t.due)}</small>
              </div>
              <Badge>{t.status}</Badge>
            </a>
          ))}
        </Card>
        <Card title="Leave balance" action={<More to="leave" label="Request leave" />}>
          {balance.map((b) => (
            <div className="list-item" key={b.type}>
              <div>
                <strong>{b.type}</strong>
                <small>
                  {b.pending} pending · {b.used} approved
                </small>
              </div>
              <b>
                {b.available} of {b.total}
              </b>
            </div>
          ))}
        </Card>
      </div>
      <Card title="Recent updates">
        {!d.notifications.length ? (
          <Empty text="No notifications yet" />
        ) : (
          d.notifications.slice(0, 4).map((n) => (
            <a href={'#' + n.path} key={n._id} className="list-item">
              <div>{n.message}</div>
              <small>{dateLabel(n.created)}</small>
            </a>
          ))
        )}
      </Card>
    </>
  );
}
export function Team() {
  const { data } = useCRM(),
    edit = useEditor(),
    users = data.users.filter((u) => u.role === 'employee');
  const fields = [
    ['name', 'Full name'],
    ['department', 'Department'],
    ['salary', 'Monthly gross pay (₹)', 'number'],
    ['shift', 'Shift (IST)'],
    ['phone', 'Phone', 'tel', opt],
  ];
  return (
    <>
      <Heading title="People" sub="Manage employee accounts, shifts and compensation.">
        <Button
          icon={Plus}
          onClick={() =>
            edit(
              'Add employee',
              '/employees',
              [
                ...fields,
                ['email', 'Work email', 'email'],
                [
                  'password',
                  'Initial password',
                  'password',
                  { minLength: 10, placeholder: 'At least 10 characters' },
                ],
              ],
              { shift: '09:30 – 18:30' },
              'Create employee',
              'Share the initial password privately. Ask the employee to change it after signing in.',
            )
          }
        >
          Add Employee
        </Button>
      </Heading>
      <Card title="Employee directory">
        <Table
          search="Search employee or department"
          rows={users}
          columns={[
            [
              'Employee',
              (u) => (
                <>
                  <b>{u.name}</b>
                  <small>{u._id}</small>
                </>
              ),
            ],
            [
              'Contact',
              (u) => (
                <>
                  {u.email}
                  <small>{u.phone}</small>
                </>
              ),
            ],
            ['Department', 'department'],
            ['Gross pay', (u) => rupee(u.salary)],
            ['Status', (u) => <Badge>{u.active ? 'Active' : 'Disabled'}</Badge>],
            [
              'Actions',
              (u) => (
                <div className="actions">
                  <Button
                    kind="secondary small"
                    onClick={() => edit('Edit employee', '/employees/' + u._id, fields, u)}
                  >
                    Edit
                  </Button>
                  <Access user={u} />
                </div>
              ),
            ],
          ]}
        />
      </Card>
    </>
  );
}
function Decision({ url, details }) {
  const edit = useEditor();
  return (
    <div className="actions">
      {['Approved', 'Rejected'].map((status) => {
        const label = status === 'Approved' ? 'Approve' : 'Reject';
        return (
          <Button
            key={status}
            kind={status === 'Approved' ? 'small' : 'small outline-red'}
            onClick={() =>
              edit(
                label + ' request',
                url,
                [['note', 'Decision note (optional)', 'textarea', opt]],
                {},
                label,
                details,
                { extra: { status }, danger: status === 'Rejected' },
              )
            }
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
}
export function Attendance() {
  const { data } = useCRM(),
    admin = data.user.role === 'admin',
    edit = useEditor(),
    [period, setPeriod] = useState('');
  const rows = data.shifts.filter((s) => s.date.startsWith(period));
  return (
    <>
      <Heading title="Attendance" sub="Shift times use IST. Working hours exclude breaks.">
        {!admin && (
          <Button
            kind="secondary"
            onClick={() =>
              edit(
                'Correct clock-out',
                '/corrections',
                [
                  ['date', 'Shift date', 'date', { max: day() }],
                  ['end', 'Correct clock-out (IST)', 'time'],
                  ['reason', 'Reason', 'textarea'],
                ],
                { date: day() },
                'Request correction',
              )
            }
          >
            Request Correction
          </Button>
        )}
        <Export
          rows={rows.map((s) => ({
            ...s,
            clockIn: time(s.start),
            clockOut: time(s.end),
            hours: hours(s).toFixed(2),
          }))}
          name="attendance"
          fields={['userId', 'date', 'clockIn', 'clockOut', 'hours']}
        />
      </Heading>
      {!admin && (
        <>
          <ClockPanel />
          <Calendar
            shifts={data.shifts}
            leaves={data.leaves}
            period={period || month()}
            onChange={setPeriod}
          />
        </>
      )}
      <Card
        title="Attendance log"
        action={
          <div className="actions">
            <input
              type="month"
              aria-label="Attendance month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            />
            {period && (
              <Button kind="secondary small" onClick={() => setPeriod('')}>
                All
              </Button>
            )}
          </div>
        }
      >
        <Table
          rows={rows}
          columns={[
            ...(admin ? [['Employee', (s) => findName(data.users, s.userId)]] : []),
            ['Date', (s) => dateLabel(s.date)],
            ['Clock in', (s) => time(s.start)],
            ['Clock out', (s) => time(s.end)],
            ['Hours', (s) => hours(s).toFixed(2)],
            [
              'Status',
              (s) => <Badge>{s.paused ? 'Break' : s.open ? 'Present' : 'Completed'}</Badge>,
            ],
            [
              'Correction',
              (s) =>
                !s.correction ? (
                  '—'
                ) : admin && s.correction.status === 'Pending' ? (
                  <Decision
                    url={'/corrections/' + s._id}
                    details={s.correction.end + ' IST · ' + s.correction.reason}
                  />
                ) : (
                  <>
                    <Badge>{s.correction.status}</Badge>
                    <small>{s.correction.note}</small>
                  </>
                ),
            ],
          ]}
        />
      </Card>
    </>
  );
}
export function Leave() {
  const { data, act, modal, close } = useCRM(),
    admin = data.user.role === 'admin',
    rows = data.leaves,
    [year, setYear] = useState(day().slice(0, 4)),
    bal = balances(rows, year);
  function request() {
    modal(
      'Apply for leave',
      <Form
        fields={[
          ['type', 'Leave type', leaveTypes],
          ['from', 'From', 'date'],
          ['to', 'To', 'date'],
          ['reason', 'Reason', 'textarea'],
        ]}
        initial={{ type: 'Casual' }}
        cancel={close}
        onSave={async (b) => {
          await act('/leaves', b, 'Leave request submitted');
          setYear(b.from.slice(0, 4));
          close();
        }}
        submit="Submit leave request"
      >
        <p className="notice">
          Both dates count. Include weekends only if they are part of your leave. Submit separate
          requests for each calendar year.
        </p>
      </Form>,
    );
  }
  const years = [...new Set([day().slice(0, 4), ...rows.map((l) => l.from.slice(0, 4))])].sort();
  return (
    <>
      <Heading
        title={admin ? 'Leave Approvals' : 'My Leave'}
        sub={
          admin
            ? 'Review employee requests and record your decision.'
            : 'Pending requests reserve days until a decision is made.'
        }
      >
        {!admin && (
          <>
            <select aria-label="Leave year" value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <Button icon={Plus} onClick={request}>
              Apply for Leave
            </Button>
          </>
        )}
      </Heading>
      {admin ? (
        <Metrics
          items={['Pending', 'Approved', 'Rejected'].map((s, i) => [
            s,
            rows.filter((l) => l.status === s).length,
            [Hourglass, UserCheck, CalendarDays][i],
          ])}
        />
      ) : (
        <Metrics
          items={bal.map((b) => [
            b.type + ' leave',
            b.available + ' / ' + b.total,
            CalendarDays,
            b.used + ' approved · ' + b.pending + ' pending',
          ])}
        />
      )}
      <Card title={admin ? 'Employee requests' : 'Request history'}>
        <Table
          rows={admin ? rows : rows.filter((l) => l.from.startsWith(year))}
          columns={[
            ...(admin
              ? [
                  [
                    'Employee',
                    (l) => {
                      const u = data.users.find((x) => x._id === l.userId);
                      return (
                        <>
                          <b>{u?.name}</b>
                          <small>
                            {u?.department} · {u?._id}
                          </small>
                          <small>
                            {u?.email} {u?.phone}
                          </small>
                        </>
                      );
                    },
                  ],
                ]
              : []),
            [
              'Type',
              (l) => (
                <>
                  {l.type}
                  <small>{l._id}</small>
                </>
              ),
            ],
            ['Dates', (l) => dateLabel(l.from) + ' – ' + dateLabel(l.to)],
            ['Days', 'days'],
            ['Reason', 'reason'],
            [
              'Decision',
              (l) =>
                admin && l.status === 'Pending' ? (
                  <Decision
                    url={'/leaves/' + l._id}
                    details={l.type + ' · ' + l.days + ' day(s) · ' + l.reason}
                  />
                ) : (
                  <>
                    <Badge>{l.status}</Badge>
                    <small>{l.note}</small>
                  </>
                ),
            ],
          ]}
        />
      </Card>
    </>
  );
}
export function Tasks() {
  const { data } = useCRM(),
    admin = data.user.role === 'admin',
    edit = useEditor();
  return (
    <>
      <Heading
        title={admin ? 'Team Tasks' : 'My Tasks'}
        sub="Track work from assignment to completion."
      >
        {admin && (
          <Button
            icon={Plus}
            disabled={!staffList(data.users).length}
            onClick={() =>
              edit(
                'Assign a task',
                '/tasks',
                [
                  employeeField(data.users),
                  ['title', 'Task'],
                  ['due', 'Due date', 'date'],
                  ['notes', 'Notes', 'textarea', opt],
                ],
                { due: day() },
                'Assign task',
              )
            }
          >
            Assign Task
          </Button>
        )}
      </Heading>
      <Metrics
        items={taskStates.map((s, i) => [
          s,
          data.tasks.filter((t) => t.status === s).length,
          [ClipboardList, Clock, CheckCircle2][i],
        ])}
      />
      <Card>
        <Table
          search="Find a task"
          rows={data.tasks}
          columns={[
            [
              'Task',
              (t) => (
                <>
                  <b>{t.title}</b>
                  <small>{t.notes}</small>
                </>
              ),
            ],
            ...(admin ? [['Assigned to', (t) => findName(data.users, t.userId)]] : []),
            [
              'Due',
              (t) => (
                <span className={t.status !== 'Done' && t.due < day() ? 'late' : ''}>
                  {dateLabel(t.due)}
                </span>
              ),
            ],
            ['Status', (t) => <Badge>{t.status}</Badge>],
            [
              'Update',
              (t) => (
                <Button
                  kind="secondary small"
                  onClick={() =>
                    edit('Update task', '/tasks/' + t._id, [['status', 'Status', taskStates]], t)
                  }
                >
                  Update
                </Button>
              ),
            ],
          ]}
        />
      </Card>
    </>
  );
}
function PayrollForm() {
  const { data, act, close } = useCRM(),
    staff = staffList(data.users),
    [selected, set] = useState(staff[0]._id);
  const gross = staff.find((s) => s._id === selected).salary,
    basic = Math.round(gross * 0.6),
    hra = Math.round(gross * 0.25);
  return (
    <div className="stack">
      <label className="field">
        Employee
        <select value={selected} onChange={(e) => set(e.target.value)}>
          {staff.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name} · {u._id}
            </option>
          ))}
        </select>
      </label>
      <Form
        key={selected}
        cols
        fields={[
          ['month', 'Pay period', 'month', { max: month() }],
          ...Object.entries({
            basic: 'Basic',
            hra: 'HRA',
            allowances: 'Allowances',
            bonus: 'Bonus',
            pf: 'PF deduction',
            tax: 'Professional tax',
          }).map(([k, v]) => [k, v + ' (₹)', 'number']),
        ]}
        initial={{
          month: month(),
          basic,
          hra,
          allowances: gross - basic - hra,
          bonus: 0,
          pf: 0,
          tax: 0,
        }}
        submit="Issue payslip"
        cancel={close}
        onSave={async (b) => {
          await act('/payroll', { ...b, userId: selected }, 'Payslip issued');
          close();
        }}
      >
        <p className="notice span">
          Suggested split for {rupee(gross)} gross pay. Check all amounts and enter actual
          deductions. Issuing a payslip does not transfer funds.
        </p>
      </Form>
    </div>
  );
}
export function Salary() {
  const { data, modal } = useCRM(),
    admin = data.user.role === 'admin',
    edit = useEditor();
  function view(p) {
    modal(
      'Payslip · ' + p.month,
      <div className="stack print-doc">
        <Logo />
        <h2>{data.company.name}</h2>
        <p>
          {p.name} · {p.userId} · {p.department}
        </p>
        <Details
          items={[
            ['Month', p.month],
            ['Basic pay', rupee(p.basic)],
            ['HRA', rupee(p.hra)],
            ['Allowances', rupee(p.allowances)],
            ['Bonus', rupee(p.bonus)],
            ['PF', '− ' + rupee(p.pf)],
            ['Professional tax', '− ' + rupee(p.tax)],
            ['Net pay', <b>{rupee(p.net)}</b>],
            ['Status', p.status],
            ['Payment reference', p.reference],
          ]}
        />
        <Print />
      </div>,
    );
  }
  return (
    <>
      <Heading
        title={admin ? 'Payroll' : 'Salary & Payslips'}
        sub="View monthly pay statements and payment records."
      >
        {admin && (
          <>
            <Export
              name="payroll"
              rows={data.payslips}
              fields={[
                'month',
                'userId',
                'name',
                'basic',
                'hra',
                'allowances',
                'bonus',
                'pf',
                'tax',
                'net',
                'status',
              ]}
            />
            <Button
              disabled={!staffList(data.users).length}
              icon={Plus}
              onClick={() => modal('Issue payslip', <PayrollForm />, true)}
            >
              Issue Payslip
            </Button>
          </>
        )}
      </Heading>
      <Card title="Pay statements">
        <Table
          rows={data.payslips}
          search="Search pay statements"
          columns={[
            ['Period', 'month'],
            ['Name', 'name'],
            ['Net salary', (p) => rupee(p.net)],
            ['Status', (p) => <Badge>{p.status}</Badge>],
            [
              'Actions',
              (p) => (
                <div className="actions">
                  <Button icon={FileText} kind="secondary small" onClick={() => view(p)}>
                    View Payslip
                  </Button>
                  {admin && p.status === 'Issued' && (
                    <Button
                      kind="small"
                      onClick={() =>
                        edit(
                          'Record payment',
                          '/payroll/' + p._id + '/paid',
                          [['reference', 'Bank transfer reference']],
                          {},
                          'Record payment',
                          'Confirm you have already paid ' + rupee(p.net) + ' to ' + p.name + '.',
                        )
                      }
                    >
                      Record payment
                    </Button>
                  )}
                </div>
              ),
            ],
          ]}
        />
      </Card>
    </>
  );
}

function Calendar({ shifts, leaves, period, onChange }) {
  const base = new Date(period + '-01T00:00:00Z'),
    start = (base.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Array.from({ length: count }, (_, i) => {
    const date = period + '-' + String(i + 1).padStart(2, '0');
    const shift = shifts.find((s) => s.date === date);
    const leave = leaves.find((l) => l.from <= date && l.to >= date && l.status === 'Approved');
    const label = shift
      ? shift.open
        ? 'Active'
        : hours(shift).toFixed(1) + 'h'
      : leave
        ? 'Leave'
        : date === day()
          ? 'Today'
          : '';
    return (
      <div key={date} className={date === day() ? 'today' : ''} title={date + ' ' + label}>
        <b>{i + 1}</b>
        <small className={leave ? 'on-leave' : ''}>{label}</small>
      </div>
    );
  });
  return (
    <Card
      title="Monthly calendar"
      sub="Worked hours and approved leave"
      action={
        <input
          type="month"
          value={period}
          aria-label="Calendar month"
          onChange={(e) => onChange(e.target.value)}
        />
      }
    >
      <div className="calendar">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {Array.from({ length: start }, (_, i) => (
          <span key={i} />
        ))}
        {cells}
      </div>
    </Card>
  );
}

import { z } from 'zod';
import {
  txt,
  optional,
  money,
  email,
  password,
  date,
  check,
  found,
  row,
  change,
  employee,
  newUser,
  audit,
  notify,
} from './core.js';
import {
  stages,
  leaveTypes,
  balances,
  day,
  month,
  priorities,
  ticketTypes,
  ticketStates,
  taskStates,
} from '../shared.js';

const anyStaff = 'admin employee';
const decision = z.object({ status: z.enum(['Approved', 'Rejected']), note: optional(500) });
const notifyAdmin = async (c, message, path) => {
  const admins = await c.users
    .find({ role: 'admin', active: true }, { projection: { _id: 1 } })
    .toArray();
  await Promise.all(admins.map((a) => notify(c, a._id, message, path)));
};
export function workRoutes(post, c) {
  const staffFields = {
    name: txt(80, 2),
    department: txt(75),
    salary: money,
    shift: txt(60),
    phone: optional(30),
  };
  post(
    '/employees',
    'admin',
    z.object({ ...staffFields, email, password }),
    async ({ body, user }) => {
      const { email, name, password, ...extra } = body;
      const staff = await newUser('employee', name, email, password, extra);
      await c.users.insertOne(staff);
      await audit(c, user, 'Created employee', staff._id);
      return { id: staff._id };
    },
  );
  post('/employees/:id', 'admin', z.object(staffFields), async ({ ref, user, body }) => {
    await change(c.users, { _id: ref, role: 'employee' }, body);
    await audit(c, user, 'Updated employee', ref);
  });
  post(
    '/users/:id/access',
    'admin',
    z.object({ active: z.boolean() }),
    async ({ ref, user, body }) => {
      const u = await c.users.findOneAndUpdate(
        { _id: ref, role: { $in: ['employee', 'customer'] } },
        { $set: body, $inc: { authVersion: 1 } },
      );
      found(u);
      await c.sessions.deleteMany({ userId: ref });
      await audit(c, user, body.active ? 'Restored access' : 'Disabled access', ref);
    },
  );
  const lead = z.object({
    company: txt(120),
    contact: optional(300),
    stage: z.enum(stages),
    value: money,
    userId: optional(40),
    notes: optional(1500),
    due: z.union([date, z.literal('')]).default(''),
  });
  async function saveLead({ body, user, ref }) {
    if (body.userId) await employee(c, body.userId);
    const data = ref ? await change(c.leads, { _id: ref }, body) : row('CRM', body);
    if (!ref) await c.leads.insertOne(data);
    if (body.userId) await notify(c, body.userId, 'Lead updated · ' + body.company, 'leads');
    await audit(c, user, ref ? 'Updated lead' : 'Added lead', data._id);
  }
  post('/leads', 'admin', lead, saveLead);
  post('/leads/:id', 'admin', lead, saveLead);
  post(
    '/leads/:id/progress',
    anyStaff,
    z.object({ stage: z.enum(stages), notes: optional(1500), due: z.union([date, z.literal('')]) }),
    async ({ body, user, ref }) => {
      await change(
        c.leads,
        { _id: ref, ...(user.role === 'employee' ? { userId: user._id } : {}) },
        body,
      );
      await audit(c, user, 'Updated lead stage', ref);
    },
  );
  post('/leads/:id/delete', 'admin', z.object({}), async ({ ref, user }) => {
    found(await c.leads.findOneAndDelete({ _id: ref }));
    await audit(c, user, 'Deleted lead', ref);
  });
  post(
    '/tasks',
    'admin',
    z.object({ userId: txt(), title: txt(160), notes: optional(1000), due: date }),
    async ({ body, user }) => {
      await employee(c, body.userId);
      const task = row('TASK', { ...body, status: 'To do' });
      await c.tasks.insertOne(task);
      await notify(c, body.userId, 'New task · ' + body.title, 'tasks');
      await audit(c, user, 'Assigned task', task._id);
    },
  );
  post(
    '/tasks/:id',
    anyStaff,
    z.object({ status: z.enum(taskStates) }),
    async ({ body, user, ref }) => {
      await change(
        c.tasks,
        { _id: ref, ...(user.role === 'employee' ? { userId: user._id } : {}) },
        body,
      );
    },
  );
  post(
    '/tickets',
    'employee customer',
    z.object({
      subject: txt(140),
      category: z.enum(ticketTypes),
      priority: z.enum(priorities),
      description: txt(3000),
    }),
    async ({ body, user }) => {
      const ticket = row('TKT', {
        ...body,
        userId: user._id,
        name: user.name,
        role: user.role,
        status: 'Open',
        assignee: '',
        resolution: '',
      });
      await c.tickets.insertOne(ticket);
      await notifyAdmin(
        c,
        'New ' + body.priority.toLowerCase() + ' ticket · ' + body.subject,
        'tickets',
      );
      return { id: ticket._id };
    },
  );
  post(
    '/tickets/:id',
    'admin',
    z.object({
      priority: z.enum(priorities),
      status: z.enum(ticketStates),
      resolution: optional(2000),
      assignee: optional(80),
    }),
    async ({ body, ref, user }) => {
      if (['Resolved', 'Closed'].includes(body.status))
        check(body.resolution, 'Enter a resolution before closing this ticket.');
      const t = await change(c.tickets, { _id: ref }, body);
      await notify(c, t.userId, ref + ' · ' + body.status, 'tickets');
      await audit(c, user, 'Updated ticket', ref);
    },
  );
  post(
    '/reviews',
    'customer',
    z.object({
      title: txt(120),
      review: txt(1500),
      rating: z.number().int().min(1).max(5),
      order: optional(40),
    }),
    async ({ body, user }) => {
      if (body.order) found(await c.orders.findOne({ _id: body.order, userId: user._id }));
      await c.reviews.insertOne(
        row('REV', { ...body, status: 'Pending', name: user.name, userId: user._id }),
      );
      await notifyAdmin(c, 'Review awaiting moderation · ' + body.title, 'reviews');
    },
  );
  post(
    '/reviews/:id',
    'admin',
    z.object({ status: z.enum(['Published', 'Rejected']) }),
    async ({ ref, user, body }) => {
      const review = await change(c.reviews, { _id: ref }, body);
      await notify(c, review.userId, 'Review · ' + body.status, 'reviews');
      await audit(c, user, body.status + ' review', ref);
    },
  );
  post(
    '/shifts',
    'employee',
    z.object({ action: z.enum(['in', 'out', 'pause', 'resume']) }),
    async ({ user, body }) => {
      const now = new Date(),
        userId = user._id,
        current = await c.shifts.findOne({ userId, open: true });
      if (body.action === 'in') {
        check(!current, 'Clock out before starting another shift.');
        check(
          !(await c.leaves.findOne({
            userId,
            from: { $lte: day() },
            to: { $gte: day() },
            status: 'Approved',
          })),
          'You are on approved leave today.',
        );
        await c.shifts.insertOne(
          row('ATT', {
            userId,
            date: day(),
            start: now,
            open: true,
            end: null,
            paused: null,
            pauseMs: 0,
          }),
        );
        return;
      }
      check(current, 'Clock in first.');
      const pauseMs = current.pauseMs + (current.paused ? now - current.paused : 0);
      if (body.action === 'pause') check(!current.paused, 'Break already started.');
      if (body.action === 'resume') check(current.paused, 'No active break.');
      await change(
        c.shifts,
        { _id: current._id, open: true },
        {
          pauseMs,
          paused: body.action === 'pause' ? now : null,
          ...(body.action === 'out' ? { end: now, open: false } : {}),
        },
      );
    },
  );
  post(
    '/corrections',
    'employee',
    z.object({ date, end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), reason: txt(500) }),
    async ({ user, body }) => {
      const s = found(await c.shifts.findOne({ userId: user._id, date: body.date }));
      const proposed = new Date(body.date + 'T' + body.end + ':00+05:30');
      check(
        proposed <= new Date() && proposed - s.start > s.pauseMs && !s.paused,
        'Select a past clock-out time after clock-in and finish any break.',
      );
      await change(
        c.shifts,
        { _id: s._id },
        { correction: { ...body, proposed, status: 'Pending' } },
      );
      await notifyAdmin(c, user.name + ' requested an attendance correction', 'attendance');
    },
  );
  post('/corrections/:id', 'admin', decision, async ({ ref, user, body }) => {
    const s = found(await c.shifts.findOne({ _id: ref, 'correction.status': 'Pending' }));
    const values = { correction: { ...s.correction, ...body } };
    if (body.status === 'Approved') {
      check(
        !s.paused && s.correction.proposed - s.start > s.pauseMs,
        'Break time conflicts with this correction.',
      );
      Object.assign(values, { end: s.correction.proposed, open: false });
    }
    await change(c.shifts, { _id: ref }, values);
    await notify(c, s.userId, 'Attendance correction · ' + body.status, 'attendance');
    await audit(c, user, body.status + ' correction', ref);
  });
  post(
    '/leaves',
    'employee',
    z.object({ from: date, to: date, type: z.enum(leaveTypes), reason: txt(700) }),
    async ({ body, user }) => {
      const { from, to, type } = body,
        userId = user._id,
        year = from.slice(0, 4);
      check(
        from <= to && year === to.slice(0, 4),
        'Choose a valid date range in one calendar year.',
      );
      const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
      const existing = await c.leaves
        .find({ userId, status: { $in: ['Pending', 'Approved'] } })
        .toArray();
      check(
        !existing.some((l) => l.from <= to && l.to >= from),
        'These dates overlap another request.',
      );
      check(
        !(await c.shifts.findOne({ userId, date: { $gte: from, $lte: to } })),
        'Attendance has already been recorded on these dates.',
      );
      check(
        days <= balances(existing, year).find((b) => b.type === type).available,
        'Not enough available leave days.',
      );
      const l = row('LV', { ...body, userId, days, status: 'Pending' });
      await c.leaves.insertOne(l);
      await notifyAdmin(c, user.name + ' requested ' + days + ' day(s) of leave', 'leave');
      return { id: l._id };
    },
  );
  post('/leaves/:id', 'admin', decision, async ({ ref, user, body }) => {
    const request = found(await c.leaves.findOne({ _id: ref, status: 'Pending' }));
    if (body.status === 'Approved')
      check(
        !(await c.shifts.findOne({
          userId: request.userId,
          date: { $gte: request.from, $lte: request.to },
        })),
        'Attendance was recorded during this request.',
      );
    const l = await change(c.leaves, { _id: ref, status: 'Pending' }, body);
    await notify(c, l.userId, l.type + ' leave · ' + body.status + ' · ' + l.from, 'leave');
    await audit(c, user, body.status + ' leave', ref);
  });
  post(
    '/payroll',
    'admin',
    z.object({
      userId: txt(),
      month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
      basic: money,
      hra: money,
      allowances: money,
      bonus: money,
      pf: money,
      tax: money,
    }),
    async ({ body, user }) => {
      const u = await employee(c, body.userId);
      const { basic, hra, allowances, bonus, pf, tax } = body;
      const net = basic + hra + allowances + bonus - pf - tax;
      check(
        net > 0 && body.month <= month(),
        'Net pay must be positive. Use the current month or an earlier month.',
      );
      const p = row('PAY', {
        ...body,
        name: u.name,
        department: u.department,
        net,
        status: 'Issued',
      });
      await c.payslips.insertOne(p);
      await notify(c, u._id, 'Payslip issued · ' + p.month, 'salary');
      await audit(c, user, 'Issued payslip', p._id);
    },
  );
  post(
    '/payroll/:id/paid',
    'admin',
    z.object({ reference: txt(100) }),
    async ({ user, ref, body }) => {
      const p = await change(
        c.payslips,
        { _id: ref, status: 'Issued' },
        { ...body, status: 'Paid', paidAt: new Date() },
      );
      await notify(c, p.userId, 'Salary payment recorded · ' + p.month, 'salary');
      await audit(c, user, 'Recorded payroll payment', ref);
    },
  );
}

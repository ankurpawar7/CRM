export const stages = [
  'New Lead',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
];
export const entitlement = { Casual: 12, Sick: 8, Earned: 4 };
export const leaveTypes = Object.keys(entitlement);
export const ticketTypes = [
  'Technical issue',
  'Complaint',
  'Account / Login',
  'Payment / Order',
  'Leave / HR',
  'Feature request',
  'Other',
];
export const priorities = ['Normal', 'High', 'Urgent'];
export const ticketStates = ['Open', 'In progress', 'Resolved', 'Closed'];
export const taskStates = ['To do', 'In progress', 'Done'];
export const pictures = ['laptop', 'audio', 'chair', 'watch', 'office'];
export const methods = ['Cash on delivery', 'UPI', 'Razorpay'];
export const day = (date = new Date()) =>
  new Date(+new Date(date) + 19800000).toISOString().slice(0, 10);
export const month = () => day().slice(0, 7);
export const time = (d) =>
  d
    ? new Date(d).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '—';
export const hours = (shift, now = Date.now()) =>
  Math.max(
    0,
    ((shift.end ? Date.parse(shift.end) : now) -
      Date.parse(shift.start) -
      (shift.pauseMs || 0) -
      (shift.paused ? now - Date.parse(shift.paused) : 0)) /
      3600000,
  );
export function balances(leaves, year = day().slice(0, 4)) {
  return leaveTypes.map((type) => {
    const group = leaves.filter((l) => l.type === type && l.from.startsWith(year));
    const count = (status) =>
      group.filter((l) => l.status === status).reduce((sum, l) => sum + l.days, 0);
    const used = count('Approved'),
      pending = count('Pending');
    return {
      type,
      total: entitlement[type],
      used,
      pending,
      available: entitlement[type] - used - pending,
    };
  });
}

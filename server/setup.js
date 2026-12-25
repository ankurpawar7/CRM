import { randomBytes } from 'node:crypto';
import { hashPassword, newUser, row, env, check, email, settings } from './core.js';
import { day, stages } from '../shared.js';

const generated = () => randomBytes(12).toString('base64url');
const adminPassword = env.ADMIN_PASSWORD || 'admin@19950';
const products = [
  [
    'SKU-LT-4012',
    'ProBook Enterprise 14″',
    'Laptops & Compute',
    74990,
    84990,
    42,
    'BLR-WH1',
    'laptop',
    '16 GB memory, 512 GB NVMe storage and a 14-inch full HD display.',
  ],
  [
    'SKU-AU-2104',
    'SonicPro ANC Headphones',
    'Audio & Conferencing',
    12490,
    15990,
    23,
    'MUM-WH2',
    'audio',
    'Active noise cancellation, dual microphones and up to 40 hours of playback.',
  ],
  [
    'SKU-FN-8820',
    'AeroMesh Task Chair',
    'Ergonomic Furniture',
    18900,
    22500,
    6,
    'BLR-WH1',
    'chair',
    'Contoured seat with lumbar support for long days at your desk.',
  ],
  [
    'SKU-WR-1190',
    'PulseFit Pro Watch',
    'Smart Wearables',
    6499,
    8999,
    18,
    'DEL-WH3',
    'watch',
    'AMOLED display, Bluetooth calling and up to 10 days of battery life.',
  ],
];
export async function setup(c, empty = false) {
  if (await c.users.countDocuments()) return [];
  const accounts = [];
  async function add(role, name, login, pass, extra = {}) {
    const user = await newUser(role, name, login, pass, extra);
    await c.users.insertOne(user);
    accounts.push({ role, email: login, password: pass });
    return user;
  }
  await add(
    'admin',
    empty ? 'Administrator' : 'Siddharth Nair',
    email.parse(env.ADMIN_EMAIL || 'admin@smartcrm.test'),
    adminPassword,
  );
  await c.settings.updateOne({ _id: 'company' }, { $setOnInsert: settings }, { upsert: true });
  if (!empty) {
    const staff = await add('employee', 'Kavya Menon', 'employee@smartcrm.test', {
      department: 'Product Operations',
      salary: 68000,
      shift: '09:30 – 18:30',
    });
    const customer = await add('customer', 'Ananya Rao', 'customer@smartcrm.test', {});
    await c.products.insertMany(
      products.map(([sku, name, category, price, mrp, stock, warehouse, picture, description]) =>
        row('SKU', {
          sku,
          name,
          category,
          price,
          mrp,
          stock,
          warehouse,
          picture,
          description,
          active: true,
        }),
      ),
    );
    await c.leads.insertMany(
      [
        'Horizon Logistics',
        'Malabar Retail',
        'Deccan Pharma',
        'Zenith Systems',
        'Apex Hardware',
        'Kaveri Office',
        'Noida Prints',
      ].map((company, i) =>
        row('CRM', {
          company,
          value: [840000, 1200000, 2450000, 1820000, 3200000, 1680000, 320000][i],
          stage: stages[i],
          userId: staff._id,
          contact: '',
          notes: '',
          due: '',
        }),
      ),
    );
    await c.tasks.insertOne(
      row('TASK', {
        title: 'Review Bengaluru warehouse inventory',
        userId: staff._id,
        status: 'To do',
        due: day(),
        notes: 'Review the low stock list with the purchasing team.',
      }),
    );
    await c.suppliers.insertOne(
      row('SUP', {
        name: 'Apex Office Supply',
        contact: 'orders@example.test',
        address: 'Bengaluru',
      }),
    );
    await c.tickets.insertOne(
      row('TKT', {
        userId: customer._id,
        name: customer.name,
        role: 'customer',
        category: 'Payment / Order',
        priority: 'Normal',
        subject: 'Request for an invoice',
        description: 'Where can I print my order invoice?',
        status: 'Open',
        resolution: '',
        assignee: '',
      }),
    );
  }
  return accounts;
}
export async function resetPassword(c, address) {
  const login = email.parse(address);
  const pass = generated();
  const user = await c.users.findOneAndUpdate(
    { email: login },
    {
      $set: { password: await hashPassword(pass) },
      $inc: { authVersion: 1 },
      $unset: { resetHash: '', resetUntil: '' },
    },
  );
  check(user, 'Email address not found.');
  await c.sessions.deleteMany({ userId: user._id });
  console.log('New local password for', login, pass);
}
export async function initialize(c) {
  const accounts = await setup(c, process.argv.includes('--empty'));
  if (accounts.length) {
    console.log(
      'Save these local passwords now. They are shown only once. Omit the quotes when signing in.',
    );
    console.table(accounts);
  } else console.log('Sign in with the local account you used in this folder.');
}

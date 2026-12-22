# SmartCRM Offline 1.2

For local trials on a trusted computer. The React frontend and Express API are served by one Node.js process. Application assets, fonts, product images and the server runtime are bundled. There is no database server, account setup service or internet connection required.

## First launch

Extract the ZIP into a new writable folder. Keep every extracted file together. Use Node.js 22 or newer. On Windows, double-click **Start-SmartCRM.cmd**, or run the following from that folder in a VS Code terminal.

```powershell
node start.mjs
```

Open [SmartCRM](http://localhost:5000). The first run prints a separate random password for each local account. Save these now. Choose the matching portal, enter the email and password without the quotes, then change the password in My Profile. The customer portal also supports registration. Stop with Ctrl+C.

| Portal | Local account |
| --- | --- |
| Admin | admin@smartcrm.test |
| Employee | employee@smartcrm.test |
| Customer | customer@smartcrm.test |

The same folder retains your data. The app ignores .env and all previous MongoDB credentials. Atlas accounts and orders remain separate. A new local workspace includes four sample products, a supplier, seven leads, an assigned task and a support ticket. The public dashboard preview is illustrative.

## Storage and recovery

- The default mode saves local data to **data/smartcrm.json** outside the web root. A completed file write replaces the previous snapshot. One server can write per folder. Stop the app before copying or restoring this file. Keep it private. Account passwords are salted and hashed, but business data in the JSON is readable. Anyone with write access to this folder can reset accounts. Use fictional data for demonstrations.
- For a temporary demo, run `node start.mjs --memory`. This starts with fresh samples. It does not read or update saved records. All demo changes disappear on shutdown.
- Run `node start.mjs --orders` in another terminal for the newest ten saved orders. Use `node start.mjs --check` to check the saved file. These commands refer to local files only. Check the running mode at [the health endpoint](http://localhost:5000/api/health).
- For a lost password, stop the app and run `node start.mjs --reset admin@smartcrm.test`. Substitute the local email you need. Save the generated password and restart the app. This invalidates sessions for that account. Email recovery and hosted payments are off.
- For a first launch with only an administrator, use `node start.mjs --empty` in a fresh folder. This option preserves any existing accounts.
- Use cash on delivery for trials. Manual UPI references are local records. A QR code can trigger a real payment in an external app. Avoid real transfers. Payroll, receipts and refunds are records only.

## Try a complete workflow

Use separate browser profiles or a private window for another role. Ordinary tabs in a browser profile share one login. Updates appear after actions, when returning to a tab and during a 30-second refresh while visible. Reload a page to see changes immediately.

- **Sales** — Send an enquiry through Contact. Open Admin → Sales Pipeline, edit the new lead, assign an employee, set a follow-up and move it through seven stages. The employee can update assigned leads.
- **Shopping** — Sign in as a customer, open a product, save it or add it to the cart, and check out with cash on delivery. Open Admin → Orders → View to mark it packed, shipped and delivered. Record the actual delivery receipt. The customer can print the paid invoice, choose Save as PDF or request a return. Confirm receipt of returned goods to restore stock.
- **Inventory** — Add or edit a product, then select its photo to upload JPEG, PNG or WebP up to 2 MB. Archiving removes a product from the store. Add a supplier and create a purchase order. Stock increases when the admin confirms receipt.
- **People** — Create an employee, assign work, and view task progress. Employees can clock in once per IST day, pause, resume, clock out and request a same-day clock-out correction. The calendar shows hours and approved leave.
- **Leave** — Submit a request from My Leave. An admin approves or rejects it under Leave Requests. The employee receives an in-app notification. The default policy uses 12 casual, 8 sick and 4 earned days per calendar year. Both endpoints and all intervening calendar days count. Pending applications reserve days. Change the policy in `shared.js` and rebuild if required.
- **Payroll** — Admin → Payroll → Issue Payslip. Review the suggested split and enter actual earnings and deductions. Each employee can receive one payslip per month. After paying externally, record the transfer reference. Employees can print or save their own payslips.
- **Service** — Customers and employees submit support tickets with unique IDs. An admin can assign a handler by name, set priority, reply and close tickets. Customers submit reviews, and admins publish or reject them. Only published reviews are visible to other customers.

## Troubleshooting

- If Node is missing, install [Node.js](https://nodejs.org/en/download) and reopen the terminal. Check `node -v`. Do not use Live Server or open index.html directly.
- If port 5000 is busy, stop the old server with Ctrl+C. Alternatively set `$env:SMARTCRM_PORT=5100` in PowerShell, run `node start.mjs` and open http://localhost:5100.
- If the app reports an existing window, check other terminals before restarting. If a file cannot be read, keep a copy and restore a valid backup with the app stopped. Ensure the folder is writable.
- If you see an Atlas prompt, you launched an older project. Open the newly extracted offline folder.

## Source development

The portable launcher uses dist and runtime. Editing source or running automated tests from source requires the packages in package-lock.json. Use `npm.cmd ci`, then `npm.cmd test` and `npm.cmd run bundle` to rebuild. On non-Windows systems use npm. End users can skip these downloads.

The client folder contains the React UI. server/files.js implements the local file operations. server/app.js and server/auth.js handle HTTP routes, access and session checks. Store, HR and service workflows are in server/store.js and server/work.js. The included Postman collection targets the local API. Source tests use temporary files and memory.

This is a local demonstration with one server. The app rewrites the complete file on each change. Keep datasets and photo uploads small. This build is unsuitable for public hosting or sensitive production data.

The original Growth Orbit logo comes from the supplied design. The sample catalog uses local illustrative photos from Unsplash in place of login-protected prototype links. [Laptop](https://images.unsplash.com/photo-1496181133206-80ce9b88a853) · [Audio](https://images.unsplash.com/photo-1505740420928-5e560c06d30e) · [Chair](https://images.unsplash.com/photo-1580480055273-228ff5388ef8) · [Watch](https://images.unsplash.com/photo-1523275335684-37898b6baf30) · [Office](https://images.unsplash.com/photo-1497366216548-37526070297c). See `runtime/THIRD-PARTY.txt` for bundled software licenses.

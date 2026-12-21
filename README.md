# PKS Group Hisaab (web app)

Mobile-first web app: login, dashboard, entries, approval aur user permissions.
Koi build step nahi — yeh files jaisi hain waisi GitHub repo mein daal do.

## GitHub Pages par chalana
1. Repo mein yeh saari files upload karo (`index.html`, `style.css`, `app.js`, `data.js`, `config.js`, `.nojekyll`).
2. Repo → Settings → Pages → Source: "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save.
3. 1-2 minute baad link milega: `https://<username>.github.io/<repo>/`

## Files
- `index.html` — page ka dhaancha
- `style.css` — design (mobile pehle)
- `app.js` — screens: Login, Dashboard, Entries, Nayi Entry, Admin
- `data.js` — shuruaati data (firm, businesses, accounts, categories, users, sample entries)
- `config.js` — settings (baad mein Google Sheet ka link yahan)

## Demo users (PIN)
| User | Role | PIN |
|---|---|---|
| Smit (SM) | Firm Admin | 1111 |
| Lamensa Admin | Business Admin (Restaurant) | 2222 |
| Test Admin | Firm Admin (testing) | 3333 |
| Tirth (VT) | User (Restaurant, Garden) | 4444 |
| LM Cashier | User (Restaurant) | 5555 |

## Abhi demo mode
Data us phone/browser mein hi save hota hai (localStorage). Doosre phone par alag data dikhega.
PIN login sirf demo ke liye hai, asli security nahi.

## Aage (Google Sheet sync)
Entries ke field "Firm Accounts FY 2026-27" ke Transactions tab ke columns jaise hain
(Txn ID, Date, Business, Type, Category, Party, Amount, Mode, Account, Status, Approved By…).
Agla step: Google Apps Script Web App banake `config.js` mein `SHEET_API_URL` daalna —
phir login, entries aur approval seedha Sheet se chalenge.
Tab tak Admin → "Web entries copy karo" se entries copy karke Sheet mein paste kar sakte ho.

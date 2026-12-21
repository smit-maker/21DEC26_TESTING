// Shuruaati (seed) data. Naam aur columns "Firm Accounts FY 2026-27" Google Sheet jaise hi rakhe hain,
// taaki baad mein entries seedha Sheet ke Transactions tab mein ja sakein.
// Amounts aur opening balance SAMPLE hain (sirf demo ke liye).

window.SEED = {
  settings: { firmName: "PKS Group", fy: "2026-27", autoApproveLimit: 2000 },

  businesses: [
    { id: "BIZ-01", name: "Restaurant", brand: "Lamensa (LM)" },
    { id: "BIZ-02", name: "Dome", brand: "Apricot AC Dome" },
    { id: "BIZ-03", name: "Garden", brand: "Orange + Bitter Sweet" }
  ],

  accounts: [
    { id: "AC-01", name: "VT Cash", type: "Cash", holder: "VT", opening: 59400 },
    { id: "AC-02", name: "SM Cash", type: "Cash", holder: "SM", opening: 85000 },
    { id: "AC-03", name: "PKS Cash", type: "Cash", holder: "PKS", opening: 36116 },
    { id: "AC-04", name: "Main Bank", type: "Bank", holder: "SM", opening: 529410 }
  ],

  categories: [
    { name: "Counter Sales (Restaurant)", type: "Income", biz: "Restaurant" },
    { name: "Online Sales (Restaurant)", type: "Income", biz: "Restaurant" },
    { name: "Dome Booking", type: "Income", biz: "Dome" },
    { name: "Garden Event Booking", type: "Income", biz: "Garden" },
    { name: "Other Income", type: "Income", biz: "" },
    { name: "Vegetables & Fruits", type: "Expense", biz: "Restaurant" },
    { name: "Grocery", type: "Expense", biz: "Restaurant" },
    { name: "Dairy", type: "Expense", biz: "Restaurant" },
    { name: "Gas", type: "Expense", biz: "Restaurant" },
    { name: "Salary Advance", type: "Expense", biz: "Restaurant" },
    { name: "Electricity", type: "Expense", biz: "" },
    { name: "Repair & Maintenance", type: "Expense", biz: "" },
    { name: "Decoration", type: "Expense", biz: "Garden" },
    { name: "Other Expense", type: "Expense", biz: "" },
    { name: "Cash Transfer", type: "Transfer", biz: "" }
  ],

  parties: ["PETPOOJA (Counter)", "SARDAR MARKET", "JALASAI SCOOP & BACKER", "MEGHA FOOD", "R N CORPORATION", "SWIGGY", "ZOMATO", "MGVCL"],

  // role: firm_admin = poori firm, biz_admin = apne business, user = normal
  // perms: enter, approve, edit, reject, reports, autoApprove
  users: [
    { id: "U01", login: "SMIT", name: "Smit (SM)", role: "firm_admin", biz: ["All"], cash: "SM Cash", pin: "1111", active: true,
      perms: { enter: true, approve: true, edit: true, reject: true, reports: true, autoApprove: true } },
    { id: "U02", login: "LMADMIN", name: "Lamensa Admin", role: "biz_admin", biz: ["Restaurant"], cash: "SM Cash", pin: "2222", active: true,
      perms: { enter: true, approve: true, edit: true, reject: true, reports: true, autoApprove: true } },
    { id: "U03", login: "TESTADMIN", name: "Test Admin", role: "firm_admin", biz: ["All"], cash: "PKS Cash", pin: "3333", active: true,
      perms: { enter: true, approve: true, edit: false, reject: true, reports: true, autoApprove: false } },
    { id: "U04", login: "TIRTH", name: "Tirth (VT)", role: "user", biz: ["Restaurant", "Garden"], cash: "VT Cash", pin: "4444", active: true,
      perms: { enter: true, approve: false, edit: false, reject: false, reports: false, autoApprove: true } },
    { id: "U05", login: "CASHIER", name: "LM Cashier", role: "user", biz: ["Restaurant"], cash: "VT Cash", pin: "5555", active: true,
      perms: { enter: true, approve: false, edit: false, reject: false, reports: false, autoApprove: false } }
  ],

  // Field names = Sheet columns (Txn ID, Date, Business, Type, Category, Party, Description, Amount, Mode,
  // Account (from), To Account, Bill No, Entered By, Entered On, Status, Approved By, Approved On, Remarks)
  txns: [
    ["2026-12-18", "Restaurant", "Income", "Counter Sales (Restaurant)", "PETPOOJA (Counter)", "Petpooja 18-Dec counter", 21265, "Cash", "SM Cash", "", "SMIT", "Approved"],
    ["2026-12-18", "Restaurant", "Expense", "Vegetables & Fruits", "SARDAR MARKET", "Sabji", 3850, "Cash", "VT Cash", "", "TIRTH", "Approved"],
    ["2026-12-18", "Garden", "Income", "Garden Event Booking", "MAHESHBHAI BHATIYA", "Party advance", 20000, "UPI", "Main Bank", "", "SMIT", "Approved"],
    ["2026-12-19", "Restaurant", "Income", "Counter Sales (Restaurant)", "PETPOOJA (Counter)", "Petpooja 19-Dec counter", 18740, "Cash", "SM Cash", "", "SMIT", "Approved"],
    ["2026-12-19", "Restaurant", "Income", "Online Sales (Restaurant)", "SWIGGY", "Swiggy payout", 6420, "Bank", "Main Bank", "", "SMIT", "Approved"],
    ["2026-12-19", "Restaurant", "Expense", "Dairy", "MEGHA FOOD", "Paneer + milk", 2450, "Cash", "VT Cash", "", "TIRTH", "Approved"],
    ["2026-12-19", "Dome", "Income", "Dome Booking", "", "Dome slot booking", 12000, "UPI", "Main Bank", "", "SMIT", "Approved"],
    ["2026-12-20", "Restaurant", "Income", "Counter Sales (Restaurant)", "PETPOOJA (Counter)", "Petpooja 20-Dec counter", 24310, "Cash", "SM Cash", "", "SMIT", "Approved"],
    ["2026-12-20", "Restaurant", "Expense", "Gas", "R N CORPORATION", "2 cylinder", 3900, "Cash", "VT Cash", "", "CASHIER", "Pending"],
    ["2026-12-20", "Restaurant", "Transfer", "Cash Transfer", "", "VT ko petty cash", 20000, "Cash", "SM Cash", "VT Cash", "SMIT", "Approved"],
    ["2026-12-20", "Garden", "Expense", "Decoration", "", "Flower decoration", 5500, "Cash", "VT Cash", "", "TIRTH", "Pending"],
    ["2026-12-21", "Restaurant", "Expense", "Grocery", "JALASAI SCOOP & BACKER", "Bakery items", 1250, "Cash", "VT Cash", "", "TIRTH", "Approved"],
    ["2026-12-21", "Restaurant", "Expense", "Salary Advance", "SOURAV", "Advance", 2000, "Cash", "VT Cash", "", "CASHIER", "Pending"],
    ["2026-12-21", "Dome", "Expense", "Repair & Maintenance", "", "AC service", 4800, "Cash", "PKS Cash", "", "TESTADMIN", "Rejected"]
  ]
};

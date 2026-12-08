'use strict';

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

/* ---------- Static data ---------- */
const CATS = {
  Food: ['🍜', '#FFD95A'],
  Shopping: ['🛍️', '#FF8B80'],
  Transportation: ['🚌', '#BDE8D0'],
  Bills: ['💡', '#F6B26B'],
  Entertainment: ['🎬', '#B8A9F0'],
  Health: ['💊', '#8FD3E8'],
  Salary: ['💼', '#BDE8D0'],
  Freelance: ['💻', '#BDE8D0']
};

const EXP = ['Food', 'Shopping', 'Transportation', 'Bills', 'Entertainment', 'Health'];
const INCOME_CATS = ['Salary', 'Freelance'];

const MONTHS = [
  ['2026-12', 'December 2026'],
  ['2026-11', 'November 2026'],
  ['2026-10', 'October 2026']
];

const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const INC = [4800, 5100, 4900, 5400, 5200, 5600, 5300, 5500, 5700, 5400, 5200, 5840];
const EXPS = [3100, 3300, 2900, 3600, 3200, 3400, 3500, 3000, 3300, 3100, 2900, 2300];

const YEARS = {
  L: ['2023', '2024', '2025', '2026'],
  I: [52000, 58400, 63100, 64800],
  E: [38200, 40100, 39800, 38600]
};

const AUTH = ['login', 'signup', 'forgot'];
const PAGES = ['dashboard', 'transactions', 'budgets', 'analytics', 'categories', 'settings', 'admin'];

const SUBS = {
  dashboard: "Here's your financial overview.",
  transactions: 'Search, filter and manage every entry.',
  budgets: 'Keep each category on track.',
  analytics: 'See the bigger picture.',
  categories: 'Where your money goes.',
  settings: 'Make MoniBee yours.',
  admin: 'Platform overview and account management.'
};

const T0 = [
  { id: 1, title: 'Monthly Salary', amt: 5200, type: 'income', cat: 'Salary', date: '2026-12-01', note: 'Acme Corp' },
  { id: 2, title: 'Grocery Run', amt: 86.4, type: 'expense', cat: 'Food', date: '2026-12-02', note: 'Weekly shop' },
  { id: 3, title: 'Electricity Bill', amt: 112, type: 'expense', cat: 'Bills', date: '2026-12-02', note: '' },
  { id: 4, title: 'Metro Card', amt: 40, type: 'expense', cat: 'Transportation', date: '2026-12-03', note: '' },
  { id: 5, title: 'Winter Jacket', amt: 149, type: 'expense', cat: 'Shopping', date: '2026-12-03', note: 'Sale' },
  { id: 6, title: 'Logo Project', amt: 640, type: 'income', cat: 'Freelance', date: '2026-12-04', note: 'Client work' },
  { id: 7, title: 'Movie Night', amt: 34, type: 'expense', cat: 'Entertainment', date: '2026-12-04', note: '' },
  { id: 8, title: 'Pharmacy', amt: 27.5, type: 'expense', cat: 'Health', date: '2026-12-05', note: '' },
  { id: 9, title: 'Dinner Out', amt: 62, type: 'expense', cat: 'Food', date: '2026-12-05', note: 'With friends' },
  { id: 10, title: 'Monthly Salary', amt: 5200, type: 'income', cat: 'Salary', date: '2026-11-01', note: '' },
  { id: 11, title: 'Internet Bill', amt: 55, type: 'expense', cat: 'Bills', date: '2026-11-06', note: '' },
  { id: 12, title: 'Fuel and Cabs', amt: 130, type: 'expense', cat: 'Transportation', date: '2026-11-10', note: '' },
  { id: 13, title: 'Groceries', amt: 310, type: 'expense', cat: 'Food', date: '2026-11-14', note: '' },
  { id: 14, title: 'Gym Membership', amt: 45, type: 'expense', cat: 'Health', date: '2026-11-18', note: '' }
];

const B0 = {
  Food: 400,
  Shopping: 250,
  Transportation: 120,
  Bills: 300,
  Entertainment: 100,
  Health: 80
};

const U0 = {
  name: 'Alex Morgan',
  email: 'alex@email.com',
  cur: '₹',
  theme: 'system'
};

/* ---------- State ---------- */
function freshState() {
  return {
    tx: JSON.parse(JSON.stringify(T0)),
    B: { ...B0 },
    user: { ...U0 },
    mon: MONTHS[0][0]
  };
}

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem('monibee-state'));

    if (s && Array.isArray(s.tx) && s.B && s.user) {
      if (s.user.cur === '$') s.user.cur = '₹';
      return s;
    }
  } catch (e) {
    /* Use defaults */
  }

  return freshState();
}

let st = loadState();

/* ---------- PostgreSQL Backend ---------- */
const API_URL = 'http://localhost:5000/api';

function authHeaders(json = false) {
  const headers = {};
  const token = localStorage.getItem('monibee_token');

  if (json) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  return headers;
}

function fromDatabase(row) {
  return {
    id: Number(row.id),
    title: row.title,
    amt: Number(row.amount),
    type: row.type,
    cat: row.category,
    date: String(row.transaction_date).slice(0, 10),
    note: row.note || ''
  };
}

async function loadTransactionsFromDatabase() {
  const token = localStorage.getItem('monibee_token');

  if (!token) {
    st.tx = [];
    persist();
    return;
  }

  const response = await fetch(`${API_URL}/transactions`, {
    headers: authHeaders()
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Could not load transactions from the backend.');
  }

  st.tx = data.map(fromDatabase);
  persist();
}

async function saveTransactionToDatabase(rec, id = null) {
  const payload = {
    title: rec.title,
    amount: rec.amt,
    type: rec.type,
    category: rec.cat,
    transaction_date: rec.date,
    note: rec.note || ''
  };

  const url = id
    ? `${API_URL}/transactions/${id}`
    : `${API_URL}/transactions`;

  const response = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: authHeaders(true),
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Could not save the transaction.');
  }

  return fromDatabase(data);
}

function persist() {
  try {
    localStorage.setItem('monibee-state', JSON.stringify(st));
  } catch (e) {
    /* Ignore storage errors */
  }
}

const ui = {
  range: 6,
  period: 'Monthly',
  editBudget: null,
  route: 'login',
  authReady: false,
  adminRequest: 0
};

const charts = {};
const adminState = {
  users: [],
  updatingUserIds: new Set()
};

const isAdmin = () =>
  ui.authReady && String(st.user.role || '').toLowerCase() === 'admin';

/* ---------- Formatting and maths ---------- */
const money = n => st.user.cur + Math.abs(n).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const adminMoney = n => '₹' + Number(n).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function formatAdminDate(value) {
  if (!value) return '—';

  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00`)
    : new Date(raw);

  return Number.isNaN(date.getTime())
    ? esc(raw)
    : date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
}

const sum = (a, t) =>
  a.filter(x => x.type === t).reduce((s, x) => s + x.amt, 0);

const monthTx = (key = st.mon) =>
  st.tx.filter(t => t.date.startsWith(key));

const spentByCat = a =>
  EXP.map(c =>
    a.filter(x => x.type === 'expense' && x.cat === c)
      .reduce((s, x) => s + x.amt, 0)
  );

const prevKey = key => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 2, 1);

  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0');
};

const pct = (cur, prev) =>
  prev ? ((cur - prev) / Math.abs(prev)) * 100 : 0;

const fmtPct = p =>
  (p >= 0 ? '+' : '−') + Math.abs(p).toFixed(1) + '%';

const barClass = p =>
  p > 100 ? 'o' : p > 80 ? 'w' : '';

const todayStr = () => {
  const d = new Date();

  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
};

/* ---------- Toast ---------- */
let toastTimer;

function toast(msg) {
  const t = $('#toast');

  t.textContent = '✓ ' + msg;
  t.hidden = false;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    t.hidden = true;
  }, 2600);
}

/* ---------- Charts ---------- */
function makeChart(id, config) {
  if (charts[id]) charts[id].destroy();

  const css = getComputedStyle(document.documentElement);

  Chart.defaults.color =
    css.getPropertyValue('--mut').trim() || '#6d6f69';

  Chart.defaults.font.family =
    '"Plus Jakarta Sans", Inter, sans-serif';

  const options = config.options || {};

  const defaultLabel = context => {
    const value = typeof context.parsed === 'number'
      ? context.parsed
      : context.parsed.y !== undefined
        ? context.parsed.y
        : context.parsed.x;

    return `${context.dataset.label ? context.dataset.label + ': ' : ''}${money(value)}`;
  };

  const defaultPlugins = {
    legend: {
      position: 'bottom',
      labels: {
        usePointStyle: true
      }
    },
    tooltip: {
      callbacks: {
        label: defaultLabel
      }
    }
  };

  options.plugins = Object.assign(
    {},
    defaultPlugins,
    options.plugins || {}
  );

  options.plugins.tooltip = Object.assign(
    {},
    defaultPlugins.tooltip,
    options.plugins.tooltip || {}
  );

  options.plugins.tooltip.callbacks = Object.assign(
    {},
    defaultPlugins.tooltip.callbacks,
    options.plugins.tooltip.callbacks || {}
  );

  if (config.type !== 'doughnut') {
    const scales = options.scales || {};
    const valueAxis = options.indexAxis === 'y' ? 'x' : 'y';

    scales[valueAxis] = Object.assign(
      {},
      scales[valueAxis] || {}
    );

    scales[valueAxis].ticks = Object.assign(
      {},
      scales[valueAxis].ticks || {},
      {
        callback: value => money(value)
      }
    );

    options.scales = scales;
  }

  config.options = Object.assign({
    responsive: true,
    maintainAspectRatio: false
  }, options);

  charts[id] = new Chart($('#' + id), config);
}

const GRID = {
  y: {
    grid: {
      color: 'rgba(150,150,130,.15)'
    }
  },
  x: {
    grid: {
      display: false
    }
  }
};

/* ---------- Dashboard ---------- */
function renderDashboard() {
  const mt = monthTx();
  const pt = monthTx(prevKey(st.mon));

  const inc = sum(mt, 'income');
  const exp = sum(mt, 'expense');
  const sav = inc - exp;

  const pInc = sum(pt, 'income');
  const pExp = sum(pt, 'expense');
  const pSav = pInc - pExp;

  const bal =
    sum(st.tx, 'income') - sum(st.tx, 'expense');

  const cards = [
    ['Total Balance', bal, '💰', 'var(--y)', pct(bal, bal - sav), true],
    ['Total Income', inc, '📈', 'var(--mint)', pct(inc, pInc), true],
    ['Total Expenses', exp, '🧾', '#ffe1de', pct(exp, pExp), false],
    ['Monthly Savings', sav, '🐷', 'var(--cr)', pct(sav, pSav), true]
  ];

  $('#cards').innerHTML = cards.map(c => {
    const good = c[5] ? c[4] >= 0 : c[4] <= 0;

    return `<div class="card stat">
      <div class="ic" style="background:${c[3]}">${c[2]}</div>
      <span>${c[0]}</span>
      <b>${c[1] < 0 ? '−' : ''}${money(c[1])}</b>
      <span class="pill ${good ? 'up' : 'dn'}">
        ${c[4] >= 0 ? '▲' : '▼'} ${fmtPct(c[4])} vs last month
      </span>
    </div>`;
  }).join('');

  const n = ui.range;

  makeChart('cIE', {
    type: 'bar',
    data: {
      labels: MO.slice(12 - n),
      datasets: [
        {
          label: 'Income',
          data: INC.slice(12 - n),
          backgroundColor: '#BDE8D0',
          borderRadius: 8
        },
        {
          label: 'Expenses',
          data: EXPS.slice(12 - n),
          backgroundColor: '#FF8B80',
          borderRadius: 8
        }
      ]
    },
    options: {
      scales: GRID
    }
  });

  const cs = spentByCat(mt);
  const has = cs.some(v => v > 0);

  $('#donutBox').hidden = !has;
  $('#donutEmpty').hidden = has;

  if (has) {
    makeChart('cDonut', {
      type: 'doughnut',
      data: {
        labels: EXP,
        datasets: [{
          data: cs,
          backgroundColor: EXP.map(c => CATS[c][1]),
          borderWidth: 0
        }]
      },
      options: {
        cutout: '68%'
      }
    });
  }

  const recent = [...mt]
    .sort((a, b) =>
      b.date.localeCompare(a.date) || b.id - a.id
    )
    .slice(0, 5);

  $('#recent').innerHTML = recent.length
    ? recent.map(txRow).join('')
    : emptyState(
        'No transactions this month',
        'Add a transaction to see it here.'
      );

  $('#dashBudget').innerHTML = EXP.map((c, k) => {
    const p = cs[k] / st.B[c] * 100;

    return `<div class="bitem">
      <div class="bl">
        <b>${CATS[c][0]} ${c}</b>
        <small>${money(cs[k])} / ${money(st.B[c])}</small>
      </div>
      <div class="bar">
        <i class="${barClass(p)}" style="width:${Math.min(p, 100)}%"></i>
      </div>
    </div>`;
  }).join('');
}

const txRow = t => `
  <div class="row">
    <div class="ti">${CATS[t.cat][0]}</div>
    <div class="m">
      <b>${esc(t.title)}</b><br>
      <small>${t.cat} · ${t.date}</small>
    </div>
    <span class="${t.type === 'income' ? 'inc' : 'exp'}">
      ${t.type === 'income' ? '+' : '−'}${money(t.amt)}
    </span>
  </div>`;

const emptyState = (a, b) => `
  <div class="empty">
    <div>🐝</div>
    <b>${a}</b>
    <p>${b}</p>
  </div>`;

/* ---------- Transactions ---------- */
function renderTransactions() {
  const q = $('#fq').value.trim().toLowerCase();
  const c = $('#fc').value;
  const ty = $('#ft').value;
  const d = $('#fd').value;

  const list = st.tx
    .filter(t =>
      t.title.toLowerCase().includes(q) &&
      (!c || t.cat === c) &&
      (!ty || t.type === ty) &&
      (!d || t.date >= d)
    )
    .sort((a, b) =>
      b.date.localeCompare(a.date) || b.id - a.id
    );

  $('#txBox').innerHTML = list.length
    ? `<table>
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Category</th>
            <th>Date</th>
            <th>Amount</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${list.map(t => `
            <tr>
              <td>
                <b>${CATS[t.cat][0]} ${esc(t.title)}</b>
                ${t.note ? `<br><small class="muted">${esc(t.note)}</small>` : ''}
              </td>
              <td>${t.cat}</td>
              <td>${t.date}</td>
              <td class="${t.type === 'income' ? 'inc' : 'exp'}">
                ${t.type === 'income' ? '+' : '−'}${money(t.amt)}
              </td>
              <td class="act">
                <button class="ib" data-edit="${t.id}" title="Edit" aria-label="Edit">✏️</button>
                <button class="ib" data-del="${t.id}" title="Delete" aria-label="Delete">🗑️</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`
    : emptyState(
        'No transactions found',
        'Try a different filter or add a new transaction.'
      );
}

/* ---------- Budgets ---------- */
function renderBudgets() {
  const cs = spentByCat(monthTx());

  const total = EXP.reduce((s, c) => s + st.B[c], 0);
  const spent = cs.reduce((a, b) => a + b, 0);
  const over = spent > total;

  $('#budgetOverview').innerHTML = `
    <h3>Monthly Budget Overview</h3>
    <div class="bl">
      <big>${money(spent)}</big>
      <span>of ${money(total)}</span>
    </div>
    <div class="bar">
      <i class="${over ? 'o' : ''}" style="width:${Math.min(spent / total * 100, 100)}%"></i>
    </div>
    <small class="muted">
      ${over
        ? money(spent - total) + ' over budget this month'
        : money(total - spent) + ' remaining this month'}
    </small>`;

  $('#budgetGrid').innerHTML = EXP.map((c, k) => {
    const p = cs[k] / st.B[c] * 100;
    const left = st.B[c] - cs[k];

    const badge = p > 100
      ? `<span class="pill dn">⚠ Over by ${money(-left)}</span>`
      : p > 80
        ? `<span class="pill warn">Almost there, ${money(left)} left</span>`
        : `<span class="pill up">${money(left)} remaining</span>`;

    const body = ui.editBudget === c
      ? `<form class="actions" data-budget-form="${c}" style="margin:10px 0">
          <input class="inp" type="number" min="1" step="1" value="${st.B[c]}" aria-label="Budget limit">
          <button class="btn" type="submit">Save</button>
        </form>`
      : `<div class="bl" style="margin-top:8px">
          <span>${money(cs[k])} spent</span>
          <small>Limit ${money(st.B[c])}</small>
        </div>`;

    return `<div class="card">
      <div class="bl">
        <b>${CATS[c][0]} ${c}</b>
        <button class="ib" data-editbudget="${c}" title="Edit budget" aria-label="Edit budget">✏️</button>
      </div>
      ${body}
      <div class="bar">
        <i class="${barClass(p)}" style="width:${Math.min(p, 100)}%"></i>
      </div>
      ${badge}
    </div>`;
  }).join('');
}

/* ---------- Analytics ---------- */
function renderAnalytics() {
  const y = ui.period === 'Yearly';

  const L = y ? YEARS.L : MO;
  const I = y ? YEARS.I : INC;
  const E = y ? YEARS.E : EXPS;
  const S = I.map((a, k) => a - E[k]);

  makeChart('aTrend', {
    type: 'line',
    data: {
      labels: L,
      datasets: [{
        label: 'Spending',
        data: E,
        borderColor: '#FF8B80',
        backgroundColor: 'rgba(255,139,128,.18)',
        fill: true,
        tension: .4
      }]
    },
    options: {
      scales: GRID
    }
  });

  makeChart('aIE', {
    type: 'bar',
    data: {
      labels: L,
      datasets: [
        {
          label: 'Income',
          data: I,
          backgroundColor: '#BDE8D0',
          borderRadius: 6
        },
        {
          label: 'Expense',
          data: E,
          backgroundColor: '#FFD95A',
          borderRadius: 6
        }
      ]
    },
    options: {
      scales: GRID
    }
  });

  const cs = EXP.map(c =>
    st.tx.filter(t => t.type === 'expense' && t.cat === c)
      .reduce((s, t) => s + t.amt, 0)
  );

  makeChart('aCat', {
    type: 'bar',
    data: {
      labels: EXP,
      datasets: [{
        label: 'Total spent',
        data: cs,
        backgroundColor: EXP.map(c => CATS[c][1]),
        borderRadius: 8
      }]
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: {
          display: false
        }
      },
      scales: GRID
    }
  });

  makeChart('aSave', {
    type: 'line',
    data: {
      labels: L,
      datasets: [{
        label: 'Savings',
        data: S,
        borderColor: '#2c8a5a',
        backgroundColor: 'rgba(189,232,208,.5)',
        fill: true,
        tension: .4
      }]
    },
    options: {
      scales: GRID
    }
  });
}

/* ---------- Categories ---------- */
function renderCategories() {
  $('#catGrid').innerHTML = Object.keys(CATS).map(c => {
    const n = st.tx.filter(t => t.cat === c);

    return `<div class="card stat">
      <div class="ic" style="background:${CATS[c][1]}">${CATS[c][0]}</div>
      <b style="font-size:19px">${c}</b>
      <span>${n.length} transactions · ${money(n.reduce((s, t) => s + t.amt, 0))}</span>
    </div>`;
  }).join('');
}

/* ---------- Settings ---------- */
function fillSettings() {
  const f = $('#settingsForm');

  f.name.value = st.user.name;
  f.email.value = st.user.email;
  f.cur.value = st.user.cur;
  f.theme.value = st.user.theme;

  clearErrors(f);
}

/* ---------- Admin dashboard ---------- */
function setAdminSection(section, state, message = '') {
  const loading = $(`#admin${section}Loading`);
  const error = $(`#admin${section}Error`);
  const content = $(`#admin${section}Content`);

  loading.hidden = state !== 'loading';
  error.hidden = state !== 'error';
  content.hidden = state !== 'ready';

  if (state === 'error') {
    error.textContent = message;
  }
}

async function loadAdminSection(section, endpoint, render, requestId) {
  setAdminSection(section, 'loading');

  try {
    const response = await fetch(`${API_URL}/admin/${endpoint}`, {
      headers: authHeaders()
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Could not load ${section.toLowerCase()}.`);
    }

    if (requestId !== ui.adminRequest || !isAdmin()) return;

    render(data);
    setAdminSection(section, 'ready');
  } catch (error) {
    if (requestId !== ui.adminRequest || !isAdmin()) return;
    setAdminSection(section, 'error', error.message || `Could not load ${section.toLowerCase()}.`);
  }
}

function renderAdminStats(stats) {
  const cards = [
    ['Registered users', Number(stats.totalUsers).toLocaleString('en-IN'), '👥', 'var(--y)'],
    ['Transactions', Number(stats.totalTransactions).toLocaleString('en-IN'), '🧾', 'var(--mint)'],
    ['Total income', adminMoney(stats.totalIncome), '📈', 'var(--mint)'],
    ['Total expenses', adminMoney(stats.totalExpenses), '📉', '#ffe1de']
  ];

  $('#adminStatsContent').innerHTML = cards.map(card => `
    <div class="card stat">
      <div class="ic" style="background:${card[3]}">${card[2]}</div>
      <span>${card[0]}</span>
      <b>${card[1]}</b>
    </div>
  `).join('');
}

function renderAdminUsers(users) {
  if (!Array.isArray(users)) {
    throw new Error('The server returned an invalid user list.');
  }

  adminState.users = users;
  $('#adminUsersContent').innerHTML = users.length
    ? `<table class="admin-table">
        <thead><tr>
          <th>User ID</th><th>Full name and email</th><th>Role</th>
          <th>Registered</th><th>Status</th><th>Action</th>
        </tr></thead>
        <tbody>${users.map(user => {
          const role = String(user.role || 'user');
          const status = String(user.status || 'inactive').toLowerCase();
          const isSelf = String(user.id) === String(st.user.id);
          const isAdminAccount = role.toLowerCase() === 'admin';
          const pending = adminState.updatingUserIds.has(String(user.id));
          const canChange = !isSelf && !isAdminAccount;
          const statusLabel = status === 'active' ? 'Active' : 'Inactive';
          const action = isSelf
            ? 'Your account'
            : isAdminAccount
              ? 'Admin account'
              : `<button class="btn admin-status-action ${status === 'active' ? 'ghost' : ''}"
                    data-user-status="${esc(user.id)}" ${!canChange || pending ? 'disabled' : ''}>
                    ${pending ? 'Saving…' : status === 'active' ? 'Deactivate' : 'Activate'}
                 </button>`;

          return `<tr>
            <td>${esc(user.id)}</td>
            <td>
              <span class="admin-user-name">${esc(user.name || '—')}</span>
              <small class="admin-user-email">${esc(user.email || '—')}</small>
            </td>
            <td><span class="admin-role-label">${esc(role)}</span></td>
            <td>${formatAdminDate(user.created_at)}</td>
            <td><span class="pill ${status === 'active' ? 'up' : 'dn'}">${statusLabel}</span></td>
            <td>${action}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>`
    : '<div class="empty">No users found.</div>';
}

function renderAdminTransactions(transactions) {
  if (!Array.isArray(transactions)) {
    throw new Error('The server returned an invalid transaction list.');
  }

  $('#adminTransactionsContent').innerHTML = transactions.length
    ? `<table class="admin-table">
        <thead><tr>
          <th>Transaction</th><th>User</th><th>Amount</th>
          <th>Type</th><th>Category</th><th>Date</th>
        </tr></thead>
        <tbody>${transactions.map(transaction => {
          const type = String(transaction.type || '').toLowerCase();
          return `<tr>
            <td>${esc(transaction.title || '—')}</td>
            <td>
              <span class="admin-user-name">${esc(transaction.user_name || 'Unknown user')}</span>
              <small class="admin-user-email">${esc(transaction.user_email || '—')}</small>
            </td>
            <td>${adminMoney(transaction.amount)}</td>
            <td><span class="${type === 'income' ? 'inc' : 'exp'}">${esc(type ? type[0].toUpperCase() + type.slice(1) : '—')}</span></td>
            <td>${esc(transaction.category || '—')}</td>
            <td>${formatAdminDate(transaction.transaction_date)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>`
    : '<div class="empty">No transactions found.</div>';
}

function renderAdmin() {
  if (!isAdmin()) return;

  const requestId = ++ui.adminRequest;
  loadAdminSection('Stats', 'stats', renderAdminStats, requestId);
  loadAdminSection('Users', 'users', renderAdminUsers, requestId);
  loadAdminSection('Transactions', 'transactions', renderAdminTransactions, requestId);
}

/* ---------- User and theme ---------- */
function applyUser() {
  const first = st.user.name.trim().split(/\s+/)[0] || 'there';

  $$('[data-user-name]').forEach(e => {
    e.textContent = st.user.name;
  });

  $$('[data-user-email]').forEach(e => {
    e.textContent = st.user.email;
  });

  $$('[data-avatar]').forEach(e => {
    e.textContent = (first[0] || 'A').toUpperCase();
  });

  $('#adminNav').hidden = !isAdmin();
  $('#adminBadge').hidden = !isAdmin();

  const root = document.documentElement;

  if (st.user.theme === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', st.user.theme);
  }

  return first;
}

function greeting(first) {
  const h = new Date().getHours();

  return (h < 12
    ? 'Good morning'
    : h < 18
      ? 'Good afternoon'
      : 'Good evening') + ', ' + first + '!';
}

/* ---------- Router ---------- */
const RENDER = {
  dashboard: renderDashboard,
  transactions: renderTransactions,
  budgets: renderBudgets,
  analytics: renderAnalytics,
  categories: renderCategories,
  settings: fillSettings,
  admin: renderAdmin
};

function route() {
  let r = location.hash.slice(1) || 'login';

  if (!AUTH.includes(r) && !PAGES.includes(r)) {
    r = 'login';
  }

  const token = localStorage.getItem('monibee_token');

  if (!token && PAGES.includes(r)) {
    r = 'login';
    location.hash = 'login';
  }

  if (r === 'admin' && !ui.authReady) return;

  if (r === 'admin' && !isAdmin()) {
    r = 'dashboard';
    location.hash = 'dashboard';
  }

  ui.route = r;
  closeDrawer();

  const isAuth = AUTH.includes(r);

  $('#auth').hidden = !isAuth;
  $('#app').hidden = isAuth;

  if (isAuth) {
    $$('.auth-view').forEach(v => {
      v.hidden = v.id !== 'v-' + r;
    });
    return;
  }

  $$('#nav a').forEach(a => {
    a.classList.toggle('on', a.dataset.page === r);
  });

  $$('.page').forEach(p => {
    p.classList.remove('show');
  });

  const page = $('#p-' + r);

  void page.offsetWidth;
  page.classList.add('show');

  const first = applyUser();

  $('#pageTitle').textContent =
    r === 'dashboard'
      ? greeting(first)
      : r === 'admin'
        ? 'Admin Panel'
        : r[0].toUpperCase() + r.slice(1);

  $('#pageSub').textContent = SUBS[r];

  $('#monthSel').hidden =
    !['dashboard', 'budgets'].includes(r);

  window.scrollTo(0, 0);

  RENDER[r]();
}

const go = p => {
  if (location.hash === '#' + p) {
    route();
  } else {
    location.hash = p;
  }
};

const refresh = () => {
  if (PAGES.includes(ui.route)) {
    RENDER[ui.route]();
  }
};

/* ---------- Drawer ---------- */
const openDrawer = () => {
  $('#side').classList.add('open');
  $('#scrim').classList.add('open');
};

function closeDrawer() {
  $('#side').classList.remove('open');
  $('#scrim').classList.remove('open');
}

/* ---------- Validation helpers ---------- */
function clearErrors(form) {
  $$('[data-err]', form).forEach(e => {
    e.textContent = '';
  });
}

function showErrors(form, errs) {
  clearErrors(form);

  Object.keys(errs).forEach(k => {
    const el = $(`[data-err="${k}"]`, form);

    if (el) {
      el.textContent = errs[k];
    }
  });

  return Object.keys(errs).length === 0;
}

const validEmail = v => /^\S+@\S+\.\S+$/.test(v);

/* ---------- Authentication forms ---------- */
$$('.auth-view').forEach(form => {
  form.addEventListener('submit', async e => {
    e.preventDefault();

    const mode = form.dataset.mode;
    const f = form.elements;
    const errs = {};

    if (mode === 'signup' && !f.name.value.trim()) {
      errs.name = 'Please enter your name.';
    }

    if (!validEmail(f.email.value.trim())) {
      errs.email = 'Enter a valid email address.';
    }

    if (mode !== 'forgot' && f.password.value.length < 6) {
      errs.password = 'Password needs at least 6 characters.';
    }

    if (!showErrors(form, errs)) return;

    const btn = $('button[type="submit"]', form);
    const label = btn.textContent;

    btn.disabled = true;
    btn.textContent = 'Please wait...';

    try {
      if (mode === 'forgot') {
        toast('Password reset is not connected yet.');
        return;
      }

      const endpoint = mode === 'signup'
        ? '/auth/signup'
        : '/auth/login';

      const body = {
        email: f.email.value.trim(),
        password: f.password.value
      };

      if (mode === 'signup') {
        body.name = f.name.value.trim();
      }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong.');
      }

      if (mode === 'signup') {
        toast('Account created! Please log in.');
        form.reset();
        go('login');
        return;
      }

      ui.authReady = false;
      ui.adminRequest++;
      localStorage.setItem('monibee_token', data.token);

      st.user = {
        ...st.user,
        ...data.user
      };

      await loadTransactionsFromDatabase();
      ui.authReady = true;
      persist();

      form.reset();
      toast('Welcome to MoniBee!');
      go('dashboard');

    } catch (error) {
      toast(error.message || 'Unable to connect to backend.');
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });
});


/* ---------- Logout ---------- */
$('#logout').addEventListener('click', () => {
  localStorage.removeItem('monibee_token');

  ui.authReady = false;
  ui.adminRequest++;
  st.user.role = '';
  st.tx = [];
  persist();

  toast('Logged out');
  go('login');
});


/* ---------- Top bar ---------- */
$('#burger').addEventListener('click', openDrawer);
$('#scrim').addEventListener('click', closeDrawer);

$('#bell').addEventListener('click', () => {
  toast('You are all caught up');
});

$('#adminRefresh').addEventListener('click', () => {
  if (isAdmin()) renderAdmin();
});

$('#adminUsersContent').addEventListener('click', async e => {
  const button = e.target.closest('[data-user-status]');

  if (!button || !isAdmin()) return;

  const id = button.dataset.userStatus;
  const user = adminState.users.find(item => String(item.id) === id);

  if (!user || String(user.id) === String(st.user.id)) {
    toast('You cannot deactivate your own account.');
    return;
  }

  if (String(user.role).toLowerCase() === 'admin') return;

  const status = String(user.status).toLowerCase() === 'active'
    ? 'inactive'
    : 'active';

  adminState.updatingUserIds.add(id);
  renderAdminUsers(adminState.users);

  try {
    const response = await fetch(`${API_URL}/admin/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ status })
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Could not update the account status.');
    }

    if (!data.user) {
      throw new Error('The server returned an invalid status update.');
    }

    adminState.users = adminState.users.map(item =>
      String(item.id) === id ? { ...item, ...data.user } : item
    );
    toast(data.message || 'User status updated.');
  } catch (error) {
    toast(error.message || 'Could not update the account status.');
  } finally {
    adminState.updatingUserIds.delete(id);
    if (isAdmin()) renderAdminUsers(adminState.users);
  }
});

$('#monthSel').innerHTML = MONTHS.map(m =>
  `<option value="${m[0]}">${m[1]}</option>`
).join('');

$('#monthSel').value = st.mon;

$('#monthSel').addEventListener('change', e => {
  st.mon = e.target.value;
  persist();
  refresh();
});


/* ---------- Dashboard and analytics tabs ---------- */
$('#rangeTabs').addEventListener('click', e => {
  const b = e.target.closest('button');

  if (!b) return;

  ui.range = +b.dataset.r;

  $$('#rangeTabs button').forEach(x => {
    x.classList.toggle('on', x === b);
  });

  renderDashboard();
});

$('#periodTabs').addEventListener('click', e => {
  const b = e.target.closest('button');

  if (!b) return;

  ui.period = b.dataset.p;

  $$('#periodTabs button').forEach(x => {
    x.classList.toggle('on', x === b);
  });

  renderAnalytics();
});


/* ---------- Transactions: filters, table actions, modal ---------- */
$('#fc').innerHTML += Object.keys(CATS).map(c =>
  `<option>${c}</option>`
).join('');

['fq', 'fc', 'ft', 'fd'].forEach(id => {
  $('#' + id).addEventListener('input', renderTransactions);
});

$('#txBox').addEventListener('click', async e => {
  const ed = e.target.closest('[data-edit]');
  const del = e.target.closest('[data-del]');

  if (ed) {
    openModal(st.tx.find(t => t.id === +ed.dataset.edit));
  }

  if (del) {
    const id = Number(del.dataset.del);

    try {
      const response = await fetch(
        `${API_URL}/transactions/${id}`,
        {
          method: 'DELETE',
          headers: authHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not delete transaction.');
      }

      st.tx = st.tx.filter(t => t.id !== id);

      persist();
      refresh();
      toast('Transaction deleted');

    } catch (error) {
      console.log('DELETE ERROR:', error.message);
      toast(error.message || 'Could not connect to the backend.');
    }
  }
});


/* ---------- Transaction modal ---------- */
const form = $('#txForm');

function setType(t) {
  form.type.value = t;

  $$('#typeTabs button').forEach(b => {
    b.classList.toggle('on', b.dataset.t === t);
  });

  const cats = t === 'income' ? INCOME_CATS : EXP;

  const keep = cats.includes(form.cat.value)
    ? form.cat.value
    : cats[0];

  form.cat.innerHTML = cats.map(c =>
    `<option>${c}</option>`
  ).join('');

  form.cat.value = keep;
}

function openModal(t) {
  clearErrors(form);

  $('#modalTitle').textContent =
    t ? 'Edit Transaction' : 'Add Transaction';

  form.id.value = t ? t.id : '';
  form.title.value = t ? t.title : '';
  form.amt.value = t ? t.amt : '';
  form.date.value = t ? t.date : todayStr();
  form.note.value = t ? t.note : '';

  setType(t ? t.type : 'expense');

  if (t) {
    form.cat.value = t.cat;
  }

  $('#modal').hidden = false;
  form.title.focus();
}

const closeModal = () => {
  $('#modal').hidden = true;
};

$('#addTx').addEventListener('click', () => {
  openModal(null);
});

$('#cancelTx').addEventListener('click', closeModal);

$('#modal').addEventListener('click', e => {
  if (e.target.id === 'modal') {
    closeModal();
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    closeDrawer();
  }
});

$('#typeTabs').addEventListener('click', e => {
  const b = e.target.closest('button');

  if (b) {
    setType(b.dataset.t);
  }
});


/* ---------- Save transaction to PostgreSQL ---------- */
form.addEventListener('submit', async e => {
  e.preventDefault();

  const errs = {};

  if (!form.title.value.trim()) {
    errs.title = 'Give it a title.';
  }

  if (!(parseFloat(form.amt.value) > 0)) {
    errs.amt = 'Enter an amount above zero.';
  }

  if (!form.date.value) {
    errs.date = 'Pick a date.';
  }

  if (!showErrors(form, errs)) return;

  const editingId = form.id.value
    ? Number(form.id.value)
    : null;

  const rec = {
    title: form.title.value.trim(),
    amt: Math.round(parseFloat(form.amt.value) * 100) / 100,
    type: form.type.value,
    cat: form.cat.value,
    date: form.date.value,
    note: form.note.value.trim()
  };

  const saveButton = $('button[type="submit"]', form);
  const oldLabel = saveButton.textContent;

  saveButton.disabled = true;
  saveButton.textContent = 'Saving...';

  try {
    const saved = await saveTransactionToDatabase(rec, editingId);

    if (editingId) {
      st.tx = st.tx.map(t =>
        t.id === editingId ? saved : t
      );
    } else {
      st.tx.unshift(saved);
    }

    persist();
    closeModal();
    refresh();

    toast(
      editingId
        ? 'Transaction updated'
        : 'Transaction added'
    );

  } catch (error) {
    console.error(error);
    toast(error.message || 'Could not connect to the backend.');

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = oldLabel;
  }
});


/* ---------- Budgets: inline edit ---------- */
$('#budgetGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-editbudget]');

  if (b) {
    ui.editBudget = b.dataset.editbudget;
    renderBudgets();

    const i = $('[data-budget-form] input');

    if (i) i.focus();
  }
});

$('#budgetGrid').addEventListener('submit', e => {
  const f = e.target.closest('[data-budget-form]');

  if (!f) return;

  e.preventDefault();

  const v = parseFloat($('input', f).value);

  if (!(v > 0)) {
    toast('Enter a budget above zero');
    return;
  }

  st.B[f.dataset.budgetForm] = v;
  ui.editBudget = null;

  persist();
  renderBudgets();
  toast('Budget updated');
});


/* ---------- Settings ---------- */
$('#settingsForm').addEventListener('submit', e => {
  e.preventDefault();

  const f = e.target;
  const errs = {};

  if (!f.name.value.trim()) {
    errs.name = 'Name cannot be empty.';
  }

  if (!validEmail(f.email.value.trim())) {
    errs.email = 'Enter a valid email address.';
  }

  if (!showErrors(f, errs)) return;

  st.user = {
    ...st.user,
    name: f.name.value.trim(),
    email: f.email.value.trim(),
    cur: f.cur.value,
    theme: f.theme.value
  };

  persist();
  applyUser();
  toast('Settings saved');
});

$('#resetData').addEventListener('click', () => {
  if (!window.confirm(
    'Reset your settings and budgets? Your saved database transactions will stay.'
  )) {
    return;
  }

  st.B = { ...B0 };

  st.user = {
    ...st.user,
    cur: '₹',
    theme: 'system'
  };

  persist();
  applyUser();
  fillSettings();
  refresh();

  toast('Settings and budgets reset');
});


/* ---------- Start application ---------- */
async function initializeMoniBee() {
  ui.authReady = false;
  applyUser();

  const token = localStorage.getItem('monibee_token');

  if (!token) {
    st.tx = [];
    persist();
    route();
    return;
  }

  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      headers: authHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Your session has expired. Please log in again.');
    }

    const currentUser = data.user || data;

    if (!currentUser || typeof currentUser !== 'object') {
      throw new Error('Could not verify the current user.');
    }

    st.user = {
      ...st.user,
      ...currentUser
    };

    await loadTransactionsFromDatabase();

    ui.authReady = true;
    persist();
    route();

    console.log('MoniBee user and transactions loaded from PostgreSQL.');

  } catch (error) {
    console.error('MoniBee session check failed:', error);

    ui.authReady = false;
    ui.adminRequest++;
    localStorage.removeItem('monibee_token');
    st.user.role = '';

    st.tx = [];
    persist();

    route();
    toast(error.message || 'Please log in again.');
  }
}

window.addEventListener('hashchange', route);
initializeMoniBee();
const API = 'http://localhost:3000/graphql';

// ══════════════════════════════════════════════════════
//  SESSION STATE
// ══════════════════════════════════════════════════════
let currentUser = null;   // { id, name, balance }
let balanceHidden = false;

// ── Page titles ────────────────────────────────────────
const pageTitles = {
  dashboard: 'Dashboard <span>Overview</span>',
  setor: 'Setor Tunai <span>Tambah saldo</span>',
  tarik: 'Tarik Tunai <span>Tarik saldo</span>',
  transfer: 'Transfer <span>Kirim uang</span>',
  bill: 'Tagihan <span>Pembayaran</span>',
  tabungan: 'Tabungan <span>Rencana masa depan</span>',
  mutasi: 'Mutasi <span>Riwayat transaksi</span>',
};

// ── GraphQL fetch helper ───────────────────────────────
async function gql(query, variables = {}) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  const data = await res.json();
  if (data.errors) throw new Error(data.errors.map(e => e.message).join('\n'));
  return data.data;
}

// ══════════════════════════════════════════════════════
//  LOGIN / LOGOUT
// ══════════════════════════════════════════════════════
async function handleLogin(e) {
  e.preventDefault();
  const userId = +document.getElementById('login-userId').value;
  const errEl = document.getElementById('loginError');

  if (!userId) {
    errEl.textContent = '⚠️ Masukkan User ID Anda';
    errEl.classList.add('visible');
    return;
  }

  errEl.classList.remove('visible');

  try {
    const data = await gql(
      `query($u:Int!){ getSaldo(userId:$u){ balance } }`,
      { u: userId }
    );

    // Also get user name
    const allUsers = await gql(`{ getUsers { id name balance } }`);
    const user = allUsers.getUsers.find(u => u.id === userId);

    if (!user) {
      errEl.textContent = '❌ User ID tidak ditemukan di sistem';
      errEl.classList.add('visible');
      return;
    }

    // Store session
    currentUser = { id: user.id, name: user.name, balance: user.balance };

    // Hide login, initialize dashboard
    document.getElementById('loginScreen').classList.add('hidden');
    initDashboard();
    showToast(`Selamat datang, ${currentUser.name}! 👋`);

  } catch (err) {
    errEl.textContent = `❌ ${err.message}`;
    errEl.classList.add('visible');
  }
}

function handleLogout() {
  currentUser = null;
  balanceHidden = false;
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('login-userId').value = '';

  // Reset to dashboard
  switchTab('dashboard', document.getElementById('nav-dashboard'));
  showToast('Anda telah keluar dari akun', 'error');
}

// ══════════════════════════════════════════════════════
//  DASHBOARD INIT
// ══════════════════════════════════════════════════════
function initDashboard() {
  if (!currentUser) return;

  const initials = currentUser.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  // Sidebar user
  document.getElementById('sidebarAvatar').textContent = initials;
  document.getElementById('sidebarName').textContent = currentUser.name;
  document.getElementById('sidebarId').textContent = `Akun Pribadi`;

  // Header
  document.getElementById('headerUser').textContent = `🔒 ${currentUser.name}`;

  // Hero
  const greetHour = new Date().getHours();
  let greet = 'Selamat datang';
  if (greetHour < 12) greet = 'Selamat Pagi';
  else if (greetHour < 15) greet = 'Selamat Siang';
  else if (greetHour < 18) greet = 'Selamat Sore';
  else greet = 'Selamat Malam';

  document.getElementById('heroGreeting').textContent = `${greet}, ${currentUser.name}! 👋`;
  updateBalanceDisplay();
  document.getElementById('heroSub').textContent = 'Akun pribadi Anda';
  document.getElementById('statStatus').textContent = '✅ Aktif';
  document.getElementById('statUpdated').textContent = new Date().toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  // Load own data
  loadDashboardMutasi();
  loadBills();
  loadTabungan();
  loadMutasi();
}

async function refreshBalance() {
  if (!currentUser) return;
  try {
    const data = await gql(`query($u:Int!){ getSaldo(userId:$u){ balance } }`, { u: currentUser.id });
    currentUser.balance = data.getSaldo.balance;
    updateBalanceDisplay();
    document.getElementById('statUpdated').textContent = new Date().toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  } catch (e) { /* silent */ }
}

function updateBalanceDisplay() {
  const el = document.getElementById('heroBalance');
  if (balanceHidden) {
    el.innerHTML = `<span>Rp ••••••••</span><button class="balance-toggle" onclick="toggleBalanceVisibility()" title="Tampilkan saldo">👁‍🗨</button>`;
  } else {
    el.innerHTML = `<span>${rupiah(currentUser.balance)}</span><button class="balance-toggle" onclick="toggleBalanceVisibility()" title="Sembunyikan saldo">👁</button>`;
  }
}

function toggleBalanceVisibility() {
  balanceHidden = !balanceHidden;
  updateBalanceDisplay();
}

// ── Recent mutasi for dashboard ────────────────────────
async function loadDashboardMutasi() {
  if (!currentUser) return;
  const el = document.getElementById('dashboardMutasi');
  el.innerHTML = '<div class="spinner">Memuat…</div>';
  try {
    const data = await gql(
      `query($u:Int!){ getMutasi(userId:$u){ id type amount created_at } }`,
      { u: currentUser.id }
    );
    const rows = data.getMutasi;
    if (!rows.length) {
      el.innerHTML = '<div class="empty"><span class="empty-icon">📋</span>Belum ada transaksi.</div>';
      return;
    }
    // Show only 5 most recent
    const recent = rows.slice(0, 5);
    el.innerHTML = renderTransactionList(recent);
  } catch (e) {
    el.innerHTML = '<div class="empty"><span class="empty-icon">📋</span>Belum ada transaksi.</div>';
  }
}

// ── Tab navigation ─────────────────────────────────────
function switchTab(name, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  if (btn) btn.classList.add('active');
  document.getElementById('pageTitle').innerHTML = pageTitles[name] || name;
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
}

// ── Result display ─────────────────────────────────────
function showResult(id, data, isError = false) {
  const el = document.getElementById(id);
  el.className = 'result-box ' + (isError ? 'error' : 'ok');
  el.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
}

function rupiah(n) {
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

// ── Toast ──────────────────────────────────────────────
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icon = type === 'success' ? '✅' : '❌';
  toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-msg">${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideOutRight 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Transaction list renderer ──────────────────────────
function renderTransactionList(rows) {
  return rows.map(m => {
    const isIn = ['TRANSFER_IN', 'SETOR'].includes(m.type);
    const iconClass = isIn ? 'income' : 'expense';
    const icon = isIn ? '⬆️' : '⬇️';
    const amtClass = isIn ? 'positive' : 'negative';
    const sign = isIn ? '+' : '-';
    const date = new Date(Number(m.created_at) || m.created_at);
    const dateStr = date.toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
    const typeLabel = m.type.replace(/_/g, ' ');

    return `
      <div class="tx-item">
        <div class="tx-icon ${iconClass}">${icon}</div>
        <div class="tx-details">
          <div class="tx-type">${typeLabel}</div>
          <div class="tx-date">${dateStr}</div>
        </div>
        <div class="tx-amount ${amtClass}">${sign} ${rupiah(m.amount)}</div>
      </div>`;
  }).join('');
}

// ══════════════════════════════════════════════════════
//  SETOR TUNAI
// ══════════════════════════════════════════════════════
async function setorTunai() {
  const amount = +document.getElementById('st-amount').value;
  if (!amount) return showResult('r-setor', 'Masukkan nominal setor', true);
  try {
    const data = await gql(
      `mutation($u:Int!,$a:Float!){ setorTunai(userId:$u,amount:$a){ message } }`,
      { u: currentUser.id, a: amount }
    );
    showResult('r-setor', data.setorTunai.message);
    showToast(`Setor berhasil: ${rupiah(amount)}`);
    document.getElementById('st-amount').value = '';
    refreshBalance();
    loadDashboardMutasi();
    loadMutasi();
  } catch (e) { showResult('r-setor', e.message, true); showToast(e.message, 'error'); }
}

// ══════════════════════════════════════════════════════
//  TARIK TUNAI
// ══════════════════════════════════════════════════════
async function tarikTunai() {
  const amount = +document.getElementById('tt-amount').value;
  if (!amount) return showResult('r-tarik', 'Masukkan nominal tarik', true);
  try {
    const data = await gql(
      `mutation($u:Int!,$a:Float!){ tarikTunai(userId:$u,amount:$a){ message } }`,
      { u: currentUser.id, a: amount }
    );
    showResult('r-tarik', data.tarikTunai.message);
    showToast(`Tarik tunai berhasil: ${rupiah(amount)}`);
    document.getElementById('tt-amount').value = '';
    refreshBalance();
    loadDashboardMutasi();
    loadMutasi();
  } catch (e) { showResult('r-tarik', e.message, true); showToast(e.message, 'error'); }
}

// ══════════════════════════════════════════════════════
//  TRANSFER
// ══════════════════════════════════════════════════════
async function doTransfer() {
  const to = +document.getElementById('tf-to').value;
  const amount = +document.getElementById('tf-amount').value;
  if (!to || !amount) return showResult('r-transfer', 'Isi semua field', true);
  if (to === currentUser.id) return showResult('r-transfer', 'Tidak bisa transfer ke akun sendiri', true);
  try {
    const data = await gql(
      `mutation($f:Int!,$t:Int!,$a:Float!){
         transfer(senderId:$f,recipientId:$t,amount:$a){ message from to amount }
       }`,
      { f: currentUser.id, t: to, a: amount }
    );
    const r = data.transfer;
    showResult('r-transfer', `${r.message}\nKe: Rekening #${r.to}\nNominal: ${rupiah(r.amount)}`);
    showToast(`Transfer ${rupiah(r.amount)} berhasil!`);
    document.getElementById('tf-to').value = '';
    document.getElementById('tf-amount').value = '';
    refreshBalance();
    loadDashboardMutasi();
    loadMutasi();
  } catch (e) { showResult('r-transfer', e.message, true); showToast(e.message, 'error'); }
}

// ══════════════════════════════════════════════════════
//  TAGIHAN (own only)
// ══════════════════════════════════════════════════════
async function loadBills() {
  if (!currentUser) return;
  const el = document.getElementById('tbl-bills');
  el.innerHTML = '<div class="spinner">Memuat tagihan…</div>';
  try {
    const data = await gql(
      `query($u:Int){ getBills(userId:$u){ id bill_name amount status } }`,
      { u: currentUser.id }
    );
    const bills = data.getBills;
    if (!bills.length) {
      el.innerHTML = '<div class="empty"><span class="empty-icon">✅</span>Tidak ada tagihan.</div>';
      return;
    }
    el.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Nama Tagihan</th><th>Nominal</th><th>Status</th></tr></thead>
          <tbody>
            ${bills.map(b => `
              <tr>
                <td><span style="font-weight:700;color:var(--accent-3)">#${b.id}</span></td>
                <td style="font-weight:600">${b.bill_name}</td>
                <td style="font-weight:600">${rupiah(b.amount)}</td>
                <td><span class="badge ${b.status === 'PAID' ? 'badge-green' : 'badge-red'}">${b.status === 'PAID' ? '● ' : '○ '}${b.status}</span></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (e) { el.innerHTML = `<div class="result-box error" style="display:block">❌ ${e.message}</div>`; }
}

async function bayarBill() {
  const billId = +document.getElementById('bp-id').value;
  if (!billId) return showResult('r-bill', 'Bill ID harus diisi', true);
  try {
    const data = await gql(
      `mutation($b:Int!){ bayarBill(billId:$b){ message billId } }`,
      { b: billId }
    );
    showResult('r-bill', `${data.bayarBill.message} (Bill #${data.bayarBill.billId})`);
    showToast(`Tagihan #${data.bayarBill.billId} berhasil dibayar!`);
    document.getElementById('bp-id').value = '';
    refreshBalance();
    loadBills();
    loadDashboardMutasi();
    loadMutasi();
  } catch (e) { showResult('r-bill', e.message, true); showToast(e.message, 'error'); }
}

// ══════════════════════════════════════════════════════
//  TABUNGAN (own only)
// ══════════════════════════════════════════════════════
async function loadTabungan() {
  if (!currentUser) return;
  const el = document.getElementById('tbl-tabungan');
  el.innerHTML = '<div class="spinner">Memuat tabungan…</div>';
  try {
    const data = await gql(
      `query($u:Int){ getTabungan(userId:$u){ id plan_name target_amount current_amount status } }`,
      { u: currentUser.id }
    );
    const rows = data.getTabungan;
    if (!rows.length) {
      el.innerHTML = '<div class="empty"><span class="empty-icon">🐷</span>Belum ada rencana tabungan.</div>';
      return;
    }
    el.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Nama Rencana</th><th>Target</th><th>Terkumpul</th><th>Progress</th><th>Status</th></tr></thead>
          <tbody>
            ${rows.map(t => {
              const pct = Math.min(100, Math.round((t.current_amount / t.target_amount) * 100));
              const statusClass = t.status === 'Completed' ? 'badge-green' : t.status === 'Active' ? 'badge-blue' : 'badge-gray';
              return `<tr>
                <td><span style="font-weight:700;color:var(--accent-3)">#${t.id}</span></td>
                <td style="font-weight:600">${t.plan_name}</td>
                <td>${rupiah(t.target_amount)}</td>
                <td style="font-weight:600;color:var(--success)">${rupiah(t.current_amount)}</td>
                <td>
                  <div class="progress-bar">
                    <div class="progress-fill" style="width:${pct}%"></div>
                  </div>
                  <div class="progress-text">${pct}%</div>
                </td>
                <td><span class="badge ${statusClass}">${t.status}</span></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (e) { el.innerHTML = `<div class="result-box error" style="display:block">❌ ${e.message}</div>`; }
}

async function buatTabungan() {
  const planName = document.getElementById('bt-name').value.trim();
  const targetAmount = +document.getElementById('bt-target').value;
  if (!planName || !targetAmount) return showResult('r-buat-tab', 'Isi semua field', true);
  try {
    const data = await gql(
      `mutation($u:Int!,$p:String!,$t:Float!){ buatTabungan(userId:$u,planName:$p,targetAmount:$t){ message planId } }`,
      { u: currentUser.id, p: planName, t: targetAmount }
    );
    showResult('r-buat-tab', `${data.buatTabungan.message} (ID: ${data.buatTabungan.planId})`);
    showToast(`Tabungan "${planName}" berhasil dibuat!`);
    document.getElementById('bt-name').value = '';
    document.getElementById('bt-target').value = '';
    loadTabungan();
  } catch (e) { showResult('r-buat-tab', e.message, true); showToast(e.message, 'error'); }
}

async function depositTabungan() {
  const planId = +document.getElementById('dep-planId').value;
  const amount = +document.getElementById('dep-amount').value;
  if (!planId || !amount) return showResult('r-dep-tab', 'Isi semua field', true);
  try {
    const data = await gql(
      `mutation($p:Int!,$a:Float!){ depositTabungan(planId:$p,amount:$a){ message total } }`,
      { p: planId, a: amount }
    );
    showResult('r-dep-tab', `${data.depositTabungan.message}\nTotal terkumpul: ${rupiah(data.depositTabungan.total)}`);
    showToast(`Deposit ${rupiah(amount)} berhasil!`);
    document.getElementById('dep-planId').value = '';
    document.getElementById('dep-amount').value = '';
    refreshBalance();
    loadTabungan();
  } catch (e) { showResult('r-dep-tab', e.message, true); showToast(e.message, 'error'); }
}

// ══════════════════════════════════════════════════════
//  MUTASI (own only)
// ══════════════════════════════════════════════════════
async function loadMutasi() {
  if (!currentUser) return;
  const el = document.getElementById('tbl-mutasi');
  el.innerHTML = '<div class="spinner">Memuat mutasi…</div>';
  try {
    const data = await gql(
      `query($u:Int!){ getMutasi(userId:$u){ id type amount created_at } }`,
      { u: currentUser.id }
    );
    const rows = data.getMutasi;
    if (!rows.length) {
      el.innerHTML = '<div class="empty"><span class="empty-icon">📋</span>Belum ada mutasi.</div>';
      return;
    }
    el.innerHTML = renderTransactionList(rows);
  } catch (e) { el.innerHTML = `<div class="result-box error" style="display:block">❌ ${e.message}</div>`; }
}

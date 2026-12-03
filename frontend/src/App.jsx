import React, { useEffect, useState } from 'react';
import {
  Activity, BedDouble, Building2, Calendar, CreditCard, DollarSign,
  FlaskConical, Globe, LayoutDashboard, LogOut, Pill, Users,
  CheckCircle2
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { apiRequest } from './api';

const COLORS = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#10b981'];

const I18N = {
  en: {
    brand: 'HMS Clinical',
    subtitle: 'Hospital Business Management',
    dashboard: 'Executive Dashboard',
    patients: 'Patients (EMR)',
    appointments: 'Appointments',
    laboratory: 'Laboratory',
    pharmacy: 'Pharmacy & FEFO',
    rooms: 'Rooms & Beds',
    billing: 'Billing & Cashier',
    finance: 'Expenses & P&L',
    revenue: 'Monthly Revenue',
    expenses: 'Monthly Expenses',
    profit: 'Net Profit',
    occupancy: 'Bed Occupancy',
    signOut: 'Sign Out'
  },
  km: {
    brand: 'ប្រព័ន្ធគ្រប់គ្រងមន្ទីរពេទ្យ',
    subtitle: 'គ្រប់គ្រងអាជីវកម្មមន្ទីរពេទ្យទំនើប',
    dashboard: 'ផ្ទាំងគ្រប់គ្រងប្រតិបត្តិ',
    patients: 'អ្នកជំងឺ (EMR)',
    appointments: 'ការណាត់ជួប',
    laboratory: 'មន្ទីរពិសោធន៍',
    pharmacy: 'ឱសថស្ថាន & ស្តុក',
    rooms: 'បន្ទប់ & គ្រែអ្នកជំងឺ',
    billing: 'វិក្កយបត្រ & ការទូទាត់',
    finance: 'ចំណាយ & ប្រាក់ចំណេញ',
    revenue: 'ចំណូលប្រចាំខែ',
    expenses: 'ចំណាយប្រចាំខែ',
    profit: 'ប្រាក់ចំណេញសុទ្ធ',
    occupancy: 'អត្រាប្រើប្រាស់គ្រែ',
    signOut: 'ចាកចេញ'
  }
};

const Badge = ({ text, tone = 'slate' }) => {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-rose-100 text-rose-700',
    blue: 'bg-sky-100 text-sky-700'
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${tones[tone] || tones.slate}`}>
      {text}
    </span>
  );
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('hms_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('hms_user') || 'null'));
  const [lang, setLang] = useState('en');
  const [currency, setCurrency] = useState('USD');
  const [tab, setTab] = useState('dashboard');
  const [username, setUsername] = useState('manager');
  const [password, setPassword] = useState('Hms@2026');
  const [authError, setAuthError] = useState('');
  const [summary, setSummary] = useState(null);
  const [patients, setPatients] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [labOrders, setLabOrders] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [toast, setToast] = useState('');

  const t = I18N[lang];

  const fmtMoney = (val) => {
    const n = Number(val || 0);
    if (currency === 'KHR') return `${Math.round(n * 4050).toLocaleString()} ៛`;
    return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: { username, password } });
      localStorage.setItem('hms_token', data.access_token);
      localStorage.setItem('hms_user', JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const logout = () => {
    localStorage.clear();
    setToken('');
    setUser(null);
  };

  const loadAll = async () => {
    if (!token) return;
    try {
      const [sum, pats, meds, rms] = await Promise.all([
        apiRequest('/dashboard/summary', { token }),
        apiRequest('/patients', { token }),
        apiRequest('/medicines', { token }),
        apiRequest('/rooms', { token })
      ]);
      setSummary(sum);
      setPatients(pats);
      setMedicines(meds);
      setRooms(rms);
      apiRequest('/invoices', { token }).then(setInvoices).catch(() => {});
      apiRequest('/expenses', { token }).then(setExpenses).catch(() => {});
      apiRequest('/lab/orders', { token }).then(setLabOrders).catch(() => {});
      apiRequest('/appointments', { token }).then(setAppointments).catch(() => {});
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { loadAll(); }, [token]);

  const checkInAppointment = async (aptId) => {
    try {
      const updated = await apiRequest(`/appointments/${aptId}/check-in`, { method: 'POST', token });
      notify(`Checked in! Queue #${updated.queue_no}`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const verifyLabOrder = async (orderId) => {
    try {
      await apiRequest(`/lab/orders/${orderId}/verify`, { method: 'POST', token });
      notify(`Lab order ${orderId} verified and released to doctor`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const payInvoiceBalance = async (inv) => {
    const bal = Number(inv.balance || 0);
    if (bal <= 0) return;
    try {
      await apiRequest('/payments', {
        method: 'POST',
        token,
        headers: { 'Idempotency-Key': `pay_${inv.id}_${Date.now()}` },
        body: { invoice_id: inv.id, method: 'cash', amount: bal.toFixed(2), reference: 'Counter settlement' }
      });
      notify(`Recorded ${fmtMoney(bal)} payment for ${inv.id}`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const dispenseQuick = async (medId) => {
    try {
      const res = await apiRequest('/pharmacy/dispenses', {
        method: 'POST',
        token,
        body: { items: [{ medicine_id: medId, quantity: 5 }] }
      });
      notify(`FEFO Dispensed! Batch ${res.items[0].batch_no} — $${res.total.amount}`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white/95 backdrop-blur rounded-2xl shadow-2xl p-8 border border-slate-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-lg shadow-teal-600/30">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">HMS Clinical Suite</h1>
              <p className="text-xs text-slate-500">Hospital Business Management System</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Username</label>
              <input value={username} onChange={e => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:outline-none text-sm" />
            </div>
            {authError && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs font-medium">{authError}</div>}
            <button type="submit" className="w-full py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition shadow-md">
              Sign In to HMS
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs text-slate-500 mb-2 font-medium">Quick Demo Accounts (Password: Hms@2026):</p>
            <div className="flex flex-wrap gap-1.5">
              {['manager', 'dr.sophea', 'reception', 'pharmacist', 'labtech', 'cashier', 'accountant'].map(u => (
                <button key={u} type="button" onClick={() => setUsername(u)}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-xs font-medium text-slate-600 transition">
                  {u}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
    { id: 'patients', label: t.patients, icon: Users },
    { id: 'appointments', label: t.appointments, icon: Calendar },
    { id: 'laboratory', label: t.laboratory, icon: FlaskConical },
    { id: 'pharmacy', label: t.pharmacy, icon: Pill },
    { id: 'rooms', label: t.rooms, icon: BedDouble },
    { id: 'billing', label: t.billing, icon: CreditCard },
    { id: 'finance', label: t.finance, icon: DollarSign }
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div className="p-5 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-teal-500 text-white flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-white text-sm leading-tight">{t.brand}</div>
            <div className="text-[11px] text-slate-400">{t.subtitle}</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button key={item.id} onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${active ? 'bg-teal-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}`}>
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <div className="text-xs font-semibold text-white">{user?.name}</div>
          <div className="text-[11px] text-teal-400 mb-3">Role: {user?.role} · {user?.department}</div>
          <button onClick={logout} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200">
            <LogOut className="w-3.5 h-3.5" /> {t.signOut}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Building2 className="w-4 h-4 text-teal-600" />
            <span>Phnom Penh Main Hospital</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">AWS Single-Server Live</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setCurrency(c => c === 'USD' ? 'KHR' : 'USD')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {currency === 'USD' ? 'USD ($)' : 'KHR (៛)'}
            </button>
            <button onClick={() => setLang(l => l === 'en' ? 'km' : 'en')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Globe className="w-3.5 h-3.5 text-teal-600" />
              {lang === 'en' ? 'English' : 'ខ្មែរ'}
            </button>
          </div>
        </header>

        {toast && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-teal-600 text-white text-sm font-medium flex items-center gap-2 shadow">
            <CheckCircle2 className="w-4 h-4" /> {toast}
          </div>
        )}

        <div className="p-6 space-y-6">
          {tab === 'dashboard' && summary && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">{t.revenue}</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{fmtMoney(summary.revenue.total)}</div>
                  <div className="text-xs text-emerald-600 mt-1 font-medium">5 Active Revenue Streams</div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">{t.expenses}</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{fmtMoney(summary.expenses.total)}</div>
                  <div className="text-xs text-slate-500 mt-1">Controlled across 5 categories</div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">{t.profit}</div>
                  <div className="text-2xl font-bold text-teal-600 mt-1">{fmtMoney(summary.profit)}</div>
                  <div className="text-xs text-teal-700 mt-1 font-semibold">{(summary.profit_margin * 100).toFixed(1)}% Net Margin</div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">{t.occupancy}</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">
                    {summary.operations.occupied_beds} / {summary.operations.total_beds}
                  </div>
                  <div className="text-xs text-sky-600 mt-1">{summary.operations.total_patients} Digital Patient Records</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800 mb-4">Revenue by Department</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.revenue.by_category.map(x => ({ name: x.category, amount: Number(x.amount) }))}>
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="amount" fill="#0d9488" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800 mb-4">Expense Breakdown</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={summary.expenses.by_category.map(x => ({ name: x.category, value: Number(x.amount) }))}
                          dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                          {summary.expenses.by_category.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'patients' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Digital Patient Registry (EMR)</h2>
                <Badge text={`${patients.length} records`} tone="blue" />
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Patient No</th>
                    <th className="px-4 py-3">Full Name</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Allergies</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-teal-700">{p.patient_no}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{p.full_name}</td>
                      <td className="px-4 py-3 text-slate-600">{p.phone}</td>
                      <td className="px-4 py-3"><Badge text={p.category} tone="blue" /></td>
                      <td className="px-4 py-3">
                        {(p.allergies || []).length
                          ? p.allergies.map(a => <span key={a} className="mr-1"><Badge text={a} tone="red" /></span>)
                          : <span className="text-slate-400 text-xs">None</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'appointments' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Appointments & Outpatient Queue</h2>
                <Badge text={`${appointments.length} scheduled`} tone="blue" />
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Queue</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map(a => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-bold text-teal-700">{a.queue_no ? `#${a.queue_no}` : '—'}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{a.patient_name} <span className="text-xs text-slate-400">({a.patient_no})</span></td>
                      <td className="px-4 py-3 text-slate-700">{a.doctor_name}</td>
                      <td className="px-4 py-3 text-slate-600">{a.reason || 'Consultation'}</td>
                      <td className="px-4 py-3"><Badge text={a.status} tone={a.status === 'checked_in' ? 'green' : 'amber'} /></td>
                      <td className="px-4 py-3">
                        {a.status === 'booked' ? (
                          <button onClick={() => checkInAppointment(a.id)}
                            className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium">
                            Check In
                          </button>
                        ) : <span className="text-xs text-slate-400">Active</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'laboratory' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Laboratory Orders & Flagged Results</h2>
                <Badge text={`${labOrders.length} orders`} tone="blue" />
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Results</th>
                    <th className="px-4 py-3">Fee</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {labOrders.map(l => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">{l.id}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{l.patient_name}</td>
                      <td className="px-4 py-3"><Badge text={l.priority} tone={l.priority === 'urgent' ? 'red' : 'slate'} /></td>
                      <td className="px-4 py-3 text-xs">
                        {(l.results || []).length ? (l.results || []).map((r, i) => (
                          <div key={i} className="flex items-center gap-1.5 mb-0.5">
                            <span className="font-mono">{r.test_id}: {r.value} {r.unit}</span>
                            <Badge text={r.flag || 'normal'} tone={r.flag === 'high' || r.flag === 'low' ? 'red' : 'green'} />
                          </div>
                        )) : <span className="text-slate-400">Awaiting results</span>}
                      </td>
                      <td className="px-4 py-3 font-medium">{fmtMoney(l.total_price)}</td>
                      <td className="px-4 py-3"><Badge text={l.status} tone={l.status === 'verified' ? 'green' : 'amber'} /></td>
                      <td className="px-4 py-3">
                        {l.status !== 'verified' ? (
                          <button onClick={() => verifyLabOrder(l.id)}
                            className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium">
                            Verify
                          </button>
                        ) : <span className="text-xs text-emerald-700 font-medium">Released</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'pharmacy' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h2 className="font-bold text-slate-800">Pharmacy & FEFO Inventory</h2>
                <p className="text-xs text-slate-500">First-Expired, First-Out dispensing · Expired batches automatically blocked</p>
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Strength</th>
                    <th className="px-4 py-3">Available Stock</th>
                    <th className="px-4 py-3">Earliest Valid Expiry</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medicines.map(m => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{m.name} <span className="text-xs text-slate-400">({m.generic_name})</span></td>
                      <td className="px-4 py-3 text-slate-600">{m.strength} {m.form}</td>
                      <td className="px-4 py-3">
                        <Badge text={`${m.available_stock} ${m.unit}`} tone={m.available_stock < m.reorder_level ? 'amber' : 'green'} />
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-600">{m.earliest_expiry ? String(m.earliest_expiry).slice(0, 10) : 'Out of stock'}</td>
                      <td className="px-4 py-3 font-medium">{fmtMoney(m.selling_price)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => dispenseQuick(m.id)}
                          className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium">
                          FEFO Dispense (5)
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'rooms' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {rooms.map(r => (
                <div key={r.bed_id} className={`p-5 rounded-xl border shadow-sm ${r.bed_status === 'occupied' ? 'bg-rose-50/40 border-rose-200' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-slate-900">Bed {r.bed_code}</span>
                    <Badge text={r.bed_status} tone={r.bed_status === 'occupied' ? 'red' : 'green'} />
                  </div>
                  <div className="text-xs text-slate-500">Ward: <span className="uppercase font-semibold">{r.ward_type}</span> · Floor {r.floor}</div>
                  <div className="text-sm font-bold text-teal-700 mt-1">{fmtMoney(r.daily_rate)} / day</div>
                  {r.patient_name && <div className="mt-3 pt-2 border-t border-rose-100 text-xs font-medium text-slate-700">Patient: {r.patient_name}</div>}
                </div>
              ))}
            </div>
          )}

          {tab === 'billing' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Invoices & Cashier Settlements</h2>
                <Badge text={`${invoices.length} invoices`} tone="blue" />
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Invoice ID</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Balance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">{inv.id}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{inv.patient_name}</td>
                      <td className="px-4 py-3 font-medium">{fmtMoney(inv.total)}</td>
                      <td className="px-4 py-3 text-emerald-700 font-medium">{fmtMoney(inv.paid)}</td>
                      <td className="px-4 py-3 text-rose-700 font-semibold">{fmtMoney(inv.balance)}</td>
                      <td className="px-4 py-3"><Badge text={inv.status} tone={inv.status === 'paid' ? 'green' : 'amber'} /></td>
                      <td className="px-4 py-3">
                        {Number(inv.balance) > 0 ? (
                          <button onClick={() => payInvoiceBalance(inv)}
                            className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium">
                            Settle Cash
                          </button>
                        ) : <span className="text-xs text-slate-400">Settled</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'finance' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Hospital Expenses & Cost Categories</h2>
                <Badge text={`${expenses.length} items`} tone="blue" />
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Expense ID</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Recurring</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map(exp => (
                    <tr key={exp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">{exp.id}</td>
                      <td className="px-4 py-3"><Badge text={exp.category} tone="blue" /></td>
                      <td className="px-4 py-3 font-medium text-slate-900">{exp.description}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{fmtMoney(exp.amount)}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{exp.recurring}</td>
                      <td className="px-4 py-3"><Badge text={exp.status} tone={exp.status === 'approved' ? 'green' : 'amber'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
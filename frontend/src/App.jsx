import React, { useEffect, useState } from 'react';
import {
  Activity, ArrowLeft, BedDouble, Building2, Calendar, CheckCircle2, CreditCard,
  DollarSign, FlaskConical, Globe, LayoutDashboard, LogOut, Pill, Shield,
  Stethoscope, Users
} from 'lucide-react';
import { apiRequest } from './api';
import CustomerWebsite from './components/CustomerWebsite';
import StaffWorkspaces from './components/StaffWorkspaces';

const ROLE_CONFIG = {
  ADM: { defaultTab: 'admin', tabs: ['dashboard', 'admin', 'patients', 'appointments', 'laboratory', 'pharmacy', 'rooms', 'billing'] },
  MGR: { defaultTab: 'dashboard', tabs: ['dashboard', 'finance', 'billing', 'rooms', 'pharmacy', 'laboratory', 'appointments', 'admin'] },
  DOC: { defaultTab: 'consultations', tabs: ['consultations', 'appointments', 'patients', 'laboratory', 'rooms', 'pharmacy'] },
  NUR: { defaultTab: 'rooms', tabs: ['rooms', 'consultations', 'appointments', 'patients', 'laboratory'] },
  REC: { defaultTab: 'appointments', tabs: ['appointments', 'patients', 'rooms', 'billing'] },
  PHA: { defaultTab: 'pharmacy', tabs: ['pharmacy', 'patients'] },
  LAB: { defaultTab: 'laboratory', tabs: ['laboratory', 'patients'] },
  CSH: { defaultTab: 'billing', tabs: ['billing', 'patients'] },
  ACC: { defaultTab: 'finance', tabs: ['finance', 'billing', 'patients'] }
};

const ALL_NAV = [
  { id: 'dashboard', en: 'Executive Dashboard', km: 'ផ្ទាំងគ្រប់គ្រងប្រតិបត្តិ', icon: LayoutDashboard },
  { id: 'consultations', en: 'Consultations (OPD)', km: 'ការពិគ្រោះជំងឺ', icon: Stethoscope },
  { id: 'appointments', en: 'Appointments & Queue', km: 'ការណាត់ជួប & ជួររង់ចាំ', icon: Calendar },
  { id: 'patients', en: 'Patients (EMR)', km: 'អ្នកជំងឺ (EMR)', icon: Users },
  { id: 'laboratory', en: 'Laboratory', km: 'មន្ទីរពិសោធន៍', icon: FlaskConical },
  { id: 'pharmacy', en: 'Pharmacy & FEFO', km: 'ឱសថស្ថាន & ស្តុក', icon: Pill },
  { id: 'rooms', en: 'Virtual Ward & Beds', km: 'បន្ទប់ & គ្រែនិម្មិត', icon: BedDouble },
  { id: 'billing', en: 'Billing & Cashier', km: 'វិក្កយបត្រ & បេឡា', icon: CreditCard },
  { id: 'finance', en: 'Expenses & Finance', km: 'ចំណាយ & ហិរញ្ញវត្ថុ', icon: DollarSign },
  { id: 'admin', en: 'Users & Audit Logs', km: 'អ្នកប្រើប្រាស់ & កំណត់ហេតុ', icon: Shield }
];

export default function App() {
  const [viewMode, setViewMode] = useState(() => (localStorage.getItem('hms_token') ? 'staff' : 'customer'));
  const [token, setToken] = useState(localStorage.getItem('hms_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('hms_user') || 'null'));
  const [lang, setLang] = useState('en');
  const [currency, setCurrency] = useState('USD');
  const [tab, setTab] = useState('dashboard');

  const [username, setUsername] = useState('dr.sophea');
  const [password, setPassword] = useState('Hms@2026');
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState('');

  const [summary, setSummary] = useState(null);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [visits, setVisits] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [labOrders, setLabOrders] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [alerts, setAlerts] = useState({ low_stock: [], near_expiry: [] });
  const [rooms, setRooms] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [claims, setClaims] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const fmtMoney = (val) => {
    const n = Number(val || 0);
    if (currency === 'KHR') return `${Math.round(n * 4050).toLocaleString()} ៛`;
    return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3800);
  };

  const handleStaffLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: { username, password } });
      localStorage.setItem('hms_token', data.access_token);
      localStorage.setItem('hms_user', JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
      const cfg = ROLE_CONFIG[data.user.role] || { defaultTab: 'patients', tabs: ['patients'] };
      setTab(cfg.defaultTab);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const staffLogout = () => {
    localStorage.removeItem('hms_token');
    localStorage.removeItem('hms_user');
    setToken('');
    setUser(null);
    setViewMode('customer');
  };

  const loadAll = async () => {
    if (!token || !user) return;
    const role = user.role;
    const allowedTabs = ROLE_CONFIG[role]?.tabs || [];

    const tasks = [
      apiRequest('/patients', { token }).then(setPatients).catch(() => {}),
      apiRequest('/doctors', { token }).then(setDoctors).catch(() => {}),
      apiRequest('/rooms', { token }).then(setRooms).catch(() => {}),
      apiRequest('/medicines', { token }).then(setMedicines).catch(() => {}),
      apiRequest('/lab/tests', { token }).then(setLabTests).catch(() => {})
    ];

    if (allowedTabs.includes('dashboard')) {
      tasks.push(apiRequest('/dashboard/summary', { token }).then(setSummary).catch(() => {}));
    }
    if (allowedTabs.includes('appointments')) {
      tasks.push(apiRequest('/appointments', { token }).then(setAppointments).catch(() => {}));
    }
    if (allowedTabs.includes('consultations')) {
      tasks.push(apiRequest('/visits', { token }).then(setVisits).catch(() => {}));
    }
    if (allowedTabs.includes('laboratory')) {
      tasks.push(apiRequest('/lab/orders', { token }).then(setLabOrders).catch(() => {}));
    }
    if (allowedTabs.includes('pharmacy')) {
      tasks.push(apiRequest('/prescriptions', { token }).then(setPrescriptions).catch(() => {}));
      tasks.push(apiRequest('/inventory/alerts', { token }).then(setAlerts).catch(() => {}));
    }
    if (allowedTabs.includes('billing')) {
      tasks.push(apiRequest('/invoices', { token }).then(setInvoices).catch(() => {}));
      tasks.push(apiRequest('/insurance/claims', { token }).then(setClaims).catch(() => {}));
    }
    if (allowedTabs.includes('finance')) {
      tasks.push(apiRequest('/expenses', { token }).then(setExpenses).catch(() => {}));
    }
    if (allowedTabs.includes('admin')) {
      tasks.push(apiRequest('/auth/users', { token }).then(setUsersList).catch(() => {}));
      tasks.push(apiRequest('/audit-logs', { token }).then(setAuditLogs).catch(() => {}));
    }

    await Promise.all(tasks);
  };

  useEffect(() => {
    if (token && user) {
      const cfg = ROLE_CONFIG[user.role];
      if (cfg && !cfg.tabs.includes(tab)) setTab(cfg.defaultTab);
      loadAll();
    }
  }, [token, user]);

  if (viewMode === 'customer' && !token) {
    return (
      <CustomerWebsite
        lang={lang}
        setLang={setLang}
        currency={currency}
        setCurrency={setCurrency}
        fmtMoney={fmtMoney}
        onSwitchToStaff={() => setViewMode('staff')}
      />
    );
  }

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-slate-950 bg-medical-grid flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-slate-900/95 backdrop-blur rounded-3xl shadow-2xl p-8 border border-slate-800 text-slate-100 animate-slide-up">
          <button
            onClick={() => setViewMode('customer')}
            className="text-xs text-teal-400 hover:text-teal-300 flex items-center gap-1.5 mb-5 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Customer Website
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-slate-950 flex items-center justify-center shadow-lg shadow-teal-500/25">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">HMS Staff Clinical Suite</h1>
              <p className="text-xs text-slate-400">Role-Isolated Operational Workspace</p>
            </div>
          </div>

          <form onSubmit={handleStaffLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Staff Username</label>
              <input value={username} onChange={e => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:ring-2 focus:ring-teal-500 focus:outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:ring-2 focus:ring-teal-500 focus:outline-none text-sm" />
            </div>
            {authError && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-medium">{authError}</div>}
            <button type="submit" className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-teal-500/20">
              Sign In to Role Workspace
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800">
            <p className="text-xs text-slate-400 mb-2 font-medium">Staff Accounts (Password: Hms@2026):</p>
            <div className="flex flex-wrap gap-1.5">
              {['admin', 'manager', 'dr.sophea', 'nurse.lina', 'reception', 'pharmacist', 'labtech', 'cashier', 'accountant'].map(u => (
                <button key={u} type="button" onClick={() => setUsername(u)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-teal-500/20 hover:text-teal-300 text-xs font-medium text-slate-300 transition">
                  {u}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allowedTabs = ROLE_CONFIG[user.role]?.tabs || ['patients'];
  const visibleNav = ALL_NAV.filter(item => allowedTabs.includes(item.id));

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="w-64 bg-slate-950 text-slate-200 flex flex-col shrink-0">
        <div className="p-5 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-white text-sm leading-tight">HMS Clinical</div>
            <div className="text-[11px] text-teal-400 font-mono">Role: {user.role}</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {visibleNav.map(item => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button key={item.id} onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/25' : 'text-slate-300 hover:bg-slate-900'
                }`}>
                <Icon className="w-4 h-4" />
                <span>{lang === 'km' ? item.km : item.en}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <div>
            <div className="text-xs font-bold text-white">{user.name}</div>
            <div className="text-[11px] text-slate-400">{user.department}</div>
          </div>
          <button onClick={staffLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300">
            <LogOut className="w-3.5 h-3.5" /> {lang === 'km' ? 'ចាកចេញ' : 'Sign Out'}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Building2 className="w-4 h-4 text-teal-600" />
            <span>Phnom Penh Main Hospital</span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
              {user.role} Workspace Live
            </span>
          </div>
          <div className="flex items-center gap-2.5">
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
          <div className="mx-6 mt-4 p-3 rounded-xl bg-teal-600 text-white text-sm font-medium flex items-center gap-2 shadow animate-slide-up">
            <CheckCircle2 className="w-4 h-4" /> {toast}
          </div>
        )}

        <div className="p-6">
          <StaffWorkspaces
            tab={tab}
            user={user}
            token={token}
            fmtMoney={fmtMoney}
            notify={notify}
            loadAll={loadAll}
            summary={summary}
            patients={patients}
            doctors={doctors}
            appointments={appointments}
            visits={visits}
            labTests={labTests}
            labOrders={labOrders}
            medicines={medicines}
            prescriptions={prescriptions}
            alerts={alerts}
            rooms={rooms}
            invoices={invoices}
            claims={claims}
            expenses={expenses}
            usersList={usersList}
            auditLogs={auditLogs}
          />
        </div>
      </main>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  Activity, ArrowRight, BedDouble, Calendar, CheckCircle2, Clock, CreditCard,
  FileText, FlaskConical, Globe, HeartPulse, Lock, LogOut, Pill, ShieldCheck,
  Sparkles, Stethoscope, UserPlus
} from 'lucide-react';
import { apiRequest } from '../api';

export default function CustomerWebsite({ lang, setLang, currency, setCurrency, fmtMoney, onSwitchToStaff }) {
  const [patToken, setPatToken] = useState(localStorage.getItem('hms_pat_token') || '');
  const [publicInfo, setPublicInfo] = useState({ doctors: [], lab_tests: [], room_tariffs: [], bed_availability: {} });
  const [portalData, setPortalData] = useState(null);
  const [authModal, setAuthModal] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    full_name: '', sex: 'female', date_of_birth: '1995-05-15', phone: '', identifier: '', password: '', address: 'Phnom Penh'
  });
  const [authErr, setAuthErr] = useState('');
  const [booking, setBooking] = useState({ doctor_id: '', start_at: '', reason: '' });
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    apiRequest('/portal/public-info')
      .then(info => {
        setPublicInfo(info);
        if (info.doctors?.[0]) {
          const tomorrow = new Date(Date.now() + 86400000);
          tomorrow.setHours(9, 0, 0, 0);
          setBooking(b => ({ ...b, doctor_id: info.doctors[0].id, start_at: tomorrow.toISOString().slice(0, 16) }));
        }
      })
      .catch(() => {});
  }, []);

  const loadPortal = async (tok = patToken) => {
    if (!tok) return;
    try {
      const data = await apiRequest('/portal/me', { token: tok });
      setPortalData(data);
    } catch {
      localStorage.removeItem('hms_pat_token');
      setPatToken('');
      setPortalData(null);
    }
  };

  useEffect(() => { loadPortal(); }, [patToken]);

  const handleCustomerAuth = async (e) => {
    e.preventDefault();
    setAuthErr('');
    try {
      if (authMode === 'login') {
        const res = await apiRequest('/portal/login', {
          method: 'POST',
          body: { identifier: authForm.identifier, password: authForm.password }
        });
        localStorage.setItem('hms_pat_token', res.access_token);
        setPatToken(res.access_token);
        setAuthModal(null);
        notify(`Welcome back, ${res.user.name}!`);
      } else {
        const res = await apiRequest('/portal/register', {
          method: 'POST',
          body: authForm
        });
        localStorage.setItem('hms_pat_token', res.access_token);
        setPatToken(res.access_token);
        setAuthModal(null);
        notify(`Portal account ready! Your Patient ID is ${res.user.patient_no}`);
      }
    } catch (err) {
      setAuthErr(err.message);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!patToken) {
      setAuthMode('register');
      setAuthModal(true);
      return;
    }
    try {
      await apiRequest('/portal/appointments', {
        method: 'POST',
        token: patToken,
        body: {
          doctor_id: booking.doctor_id,
          start_at: new Date(booking.start_at).toISOString(),
          reason: booking.reason || 'Online Portal Consultation'
        }
      });
      notify('Appointment booked! Receptionist & Doctor have received it live.');
      setBooking(b => ({ ...b, reason: '' }));
      loadPortal();
    } catch (err) {
      notify(err.message);
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await apiRequest(`/portal/appointments/${id}/cancel`, { method: 'POST', token: patToken });
      notify('Appointment cancelled.');
      loadPortal();
    } catch (err) {
      notify(err.message);
    }
  };

  const patLogout = () => {
    localStorage.removeItem('hms_pat_token');
    setPatToken('');
    setPortalData(null);
  };

  const latestApt = portalData?.appointments?.[0];
  const latestVisit = portalData?.visits?.[0];
  const latestLab = portalData?.lab_orders?.[0];
  const latestInv = portalData?.invoices?.[0];

  const journeySteps = [
    { label: 'Booked', done: Boolean(latestApt) },
    { label: latestApt?.queue_no ? `Checked In (#${latestApt.queue_no})` : 'Reception Check-In', done: latestApt?.status === 'checked_in' || latestApt?.status === 'completed' || Boolean(latestVisit) },
    { label: 'Doctor Consultation', done: Boolean(latestVisit) },
    { label: 'Lab / Pharmacy', done: latestLab?.status === 'verified' || (portalData?.prescriptions?.length > 0) },
    { label: 'Billing Settled', done: latestInv?.status === 'paid' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-teal-500 selection:text-white">
      <nav className="sticky top-0 z-40 glass-dark border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-slate-950 flex items-center justify-center shadow-lg shadow-teal-500/25">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-white tracking-tight leading-none">
                {lang === 'km' ? 'មន្ទីរពេទ្យទំនើប HMS' : 'HMS Medical Center'}
              </div>
              <div className="text-[11px] text-teal-400 mt-0.5">Phnom Penh Digital Hospital</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button onClick={() => setCurrency(c => c === 'USD' ? 'KHR' : 'USD')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white">
              {currency === 'USD' ? 'USD ($)' : 'KHR (៛)'}
            </button>
            <button onClick={() => setLang(l => l === 'en' ? 'km' : 'en')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white">
              <Globe className="w-3.5 h-3.5 text-teal-400" />
              {lang === 'en' ? 'EN' : 'ខ្មែរ'}
            </button>

            {patToken && portalData ? (
              <button onClick={patLogout}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold hover:bg-rose-500/25">
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            ) : (
              <button onClick={() => { setAuthMode('login'); setAuthModal(true); }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-teal-500/20">
                <UserPlus className="w-3.5 h-3.5" /> Patient Portal
              </button>
            )}

            <button onClick={onSwitchToStaff}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition">
              <Lock className="w-3.5 h-3.5 text-cyan-400" /> Staff Login
            </button>
          </div>
        </div>
      </nav>

      {toast && (
        <div className="max-w-7xl mx-auto px-6 pt-4">
          <div className="p-3.5 rounded-xl bg-teal-500/20 border border-teal-400/40 text-teal-200 text-sm font-medium flex items-center gap-2 animate-slide-up">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" /> {toast}
          </div>
        </div>
      )}

      {patToken && portalData ? (
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-8 animate-slide-up">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950/60 to-slate-900 border border-teal-500/25 p-6 md:p-8 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 text-teal-300 text-xs font-mono font-bold mb-2">
                  Patient ID: {portalData.profile?.patient_no}
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-white">Welcome, {portalData.profile?.full_name}</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Phone: {portalData.profile?.phone} · Category: <span className="uppercase text-teal-300 font-semibold">{portalData.profile?.category}</span>
                </p>
              </div>
              <div className="flex gap-3">
                <div className="px-4 py-3 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
                  <div className="text-xs text-slate-400">Active Queue</div>
                  <div className="text-2xl font-extrabold text-teal-400 font-mono">
                    {latestApt?.queue_no ? `#${latestApt.queue_no}` : '—'}
                  </div>
                </div>
                <div className="px-4 py-3 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
                  <div className="text-xs text-slate-400">Balance Due</div>
                  <div className="text-2xl font-extrabold text-amber-400">
                    {fmtMoney(portalData.invoices.reduce((s, i) => s + Number(i.balance || 0), 0))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Live Care Journey Sync</div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {journeySteps.map((step, idx) => (
                  <div key={idx} className={`p-3 rounded-xl border flex items-center gap-2.5 transition ${
                    step.done ? 'bg-teal-500/15 border-teal-500/40 text-teal-200' : 'bg-slate-900/60 border-slate-800 text-slate-500'
                  }`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      step.done ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {step.done ? '✓' : idx + 1}
                    </div>
                    <span className="text-xs font-semibold">{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <h2 className="font-bold text-white flex items-center gap-2 mb-4">
                <Calendar className="w-5 h-5 text-teal-400" /> Book New Appointment
              </h2>
              <form onSubmit={handleBookAppointment} className="space-y-3.5">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Select Specialist</label>
                  <select
                    required
                    value={booking.doctor_id}
                    onChange={e => setBooking({ ...booking, doctor_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  >
                    {publicInfo.doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.full_name} — {d.department}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Preferred Date & Time</label>
                  <input
                    required
                    type="datetime-local"
                    value={booking.start_at}
                    onChange={e => setBooking({ ...booking, start_at: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Symptoms / Reason</label>
                  <input
                    placeholder="e.g., General checkup, fever, follow-up"
                    value={booking.reason}
                    onChange={e => setBooking({ ...booking, reason: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <button type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-teal-500/20">
                  Confirm Online Booking
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <h2 className="font-bold text-white flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-cyan-400" /> My Appointments & Live Queue
              </h2>
              {portalData.appointments.length === 0 ? (
                <p className="text-sm text-slate-400">No appointments yet. Book your first visit on the left.</p>
              ) : (
                <div className="space-y-3">
                  {portalData.appointments.map(a => (
                    <div key={a.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-white text-sm">{a.doctor_name} <span className="text-xs text-teal-400">({a.department})</span></div>
                        <div className="text-xs text-slate-400 mt-0.5">{new Date(a.start_at).toLocaleString()} · {a.reason || 'Consultation'}</div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        {a.queue_no && (
                          <span className="px-3 py-1 rounded-lg bg-teal-500/20 text-teal-300 font-mono text-xs font-bold">
                            Queue #{a.queue_no}
                          </span>
                        )}
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${
                          a.status === 'checked_in' ? 'bg-emerald-500/20 text-emerald-300' :
                          a.status === 'booked' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {a.status}
                        </span>
                        {a.status === 'booked' && (
                          <button onClick={() => cancelAppointment(a.id)} className="text-xs text-rose-400 hover:underline">
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
              <h2 className="font-bold text-white flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-teal-400" /> Verified Lab Reports & Prescriptions
              </h2>
              {portalData.lab_orders.map(l => (
                <div key={l.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-mono text-slate-400">{l.id}</span>
                    <span className={`px-2 py-0.5 rounded-full font-semibold ${l.status === 'verified' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {l.status === 'verified' ? 'Verified & Released' : 'In Lab Processing'}
                    </span>
                  </div>
                  {l.status === 'verified' && (l.results || []).map((r, i) => (
                    <div key={i} className="flex justify-between text-slate-200 pt-1 border-t border-slate-900">
                      <span>{r.test_id}: <strong>{r.value} {r.unit}</strong></span>
                      <span className={r.flag === 'normal' ? 'text-emerald-400' : 'text-rose-400 font-bold uppercase'}>{r.flag}</span>
                    </div>
                  ))}
                </div>
              ))}
              {portalData.prescriptions.map(rx => (
                <div key={rx.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-cyan-300 flex items-center gap-1"><Pill className="w-3.5 h-3.5" /> Prescription {rx.id}</span>
                    <span className="text-slate-400 uppercase">{rx.status}</span>
                  </div>
                  {(rx.items || []).map((it, idx) => (
                    <div key={idx} className="text-slate-300">• {it.medicine_name} — {it.dose} ({it.frequency}, {it.duration_days}d)</div>
                  ))}
                </div>
              ))}
              {portalData.lab_orders.length === 0 && portalData.prescriptions.length === 0 && (
                <p className="text-xs text-slate-500">Your lab reports and e-prescriptions will appear here after your doctor visit.</p>
              )}
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
              <h2 className="font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" /> My Invoices & Insurance Split
              </h2>
              {portalData.invoices.length === 0 ? (
                <p className="text-xs text-slate-500">No invoices billed yet.</p>
              ) : (
                portalData.invoices.map(inv => (
                  <div key={inv.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-slate-300">{inv.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold uppercase ${
                        inv.status === 'paid' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>{inv.status}</span>
                    </div>
                    <div className="space-y-1 text-slate-400 border-y border-slate-900 py-2">
                      {(inv.items || []).map((it, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>{it.description}</span>
                          <span className="text-slate-200">{fmtMoney(it.amount)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-slate-300 pt-1">
                      <span>Total: <strong>{fmtMoney(inv.total)}</strong> · Insurance: <strong className="text-cyan-400">{fmtMoney(inv.insurance_portion)}</strong></span>
                      <span>Due: <strong className="text-amber-400">{fmtMoney(inv.balance)}</strong></span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <section className="relative overflow-hidden bg-medical-grid border-b border-slate-900">
            <div className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6 animate-slide-up">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" /> Connected Digital Care · Phnom Penh
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight tracking-tight">
                  Next-Generation Hospital Care,{' '}
                  <span className="bg-gradient-to-r from-teal-400 to-cyan-300 bg-clip-text text-transparent">
                    Synced in Real Time.
                  </span>
                </h1>
                <p className="text-slate-400 text-base md:text-lg max-w-2xl leading-relaxed">
                  Book specialists online, track your live outpatient queue number, access verified laboratory reports, and review transparent insurance-split invoices—all connected directly to our clinical team.
                </p>
                <div className="flex flex-wrap gap-3.5 pt-2">
                  <button
                    onClick={() => { setAuthMode('register'); setAuthModal(true); }}
                    className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-xl shadow-teal-500/25 transition"
                  >
                    Book Appointment Online <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setAuthMode('login'); setAuthModal(true); }}
                    className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-sm transition"
                  >
                    Access My Medical Records
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 relative">
                <div className="animate-float rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/70 border border-teal-500/30 p-6 shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-teal-400">
                      <Activity className="w-4 h-4" /> LIVE HOSPITAL PULSE
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                      System Online
                    </span>
                  </div>

                  <div className="h-24 rounded-2xl bg-slate-950/90 border border-slate-800 p-3 flex items-center overflow-hidden mb-5">
                    <svg viewBox="0 0 400 80" className="w-full h-full">
                      <path
                        d="M0,45 L70,45 L85,45 L95,15 L108,72 L120,25 L130,52 L142,45 L220,45 L235,45 L245,12 L258,74 L270,22 L280,50 L292,45 L400,45"
                        fill="none"
                        stroke="#14b8a6"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        className="animate-ecg"
                      />
                    </svg>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                      <div className="text-slate-400">Active Specialists</div>
                      <div className="text-2xl font-extrabold text-white mt-0.5">{publicInfo.doctors.length || 3}</div>
                      <div className="text-teal-400 text-[11px] mt-0.5">Instant Slot Sync</div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                      <div className="text-slate-400">Available Beds</div>
                      <div className="text-2xl font-extrabold text-cyan-400 mt-0.5">
                        {publicInfo.bed_availability?.available ?? '—'} / {publicInfo.bed_availability?.total ?? '—'}
                      </div>
                      <div className="text-slate-400 text-[11px] mt-0.5">General, Private & ICU</div>
                    </div>
                  </div>
                </div>

                <div className="animate-float-delayed hidden sm:flex items-center gap-3 px-4 py-3 rounded-2xl glass-dark shadow-xl absolute -bottom-5 -left-6">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Verified Lab & FEFO Pharmacy</div>
                    <div className="text-[11px] text-slate-400">Allergy-checked digital prescriptions</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-6 py-16 space-y-12">
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Our Medical Specialists</h2>
              <p className="text-sm text-slate-400 mb-6">Select a doctor to schedule an outpatient consultation</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {publicInfo.doctors.map(doc => (
                  <div key={doc.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-teal-500/50 transition flex flex-col justify-between">
                    <div className="flex items-center gap-3.5 mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-teal-500/15 text-teal-400 flex items-center justify-center">
                        <Stethoscope className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="font-bold text-white">{doc.full_name}</div>
                        <div className="text-xs text-teal-400 font-medium">{doc.department}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setBooking(b => ({ ...b, doctor_id: doc.id }));
                        setAuthMode('register');
                        setAuthModal(true);
                      }}
                      className="w-full py-2 rounded-xl bg-slate-800 hover:bg-teal-500 hover:text-slate-950 text-xs font-bold text-slate-200 transition"
                    >
                      Book with {doc.full_name}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <h3 className="font-bold text-white flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-teal-400" /> Diagnostic & Laboratory Tariffs
                </h3>
                <div className="divide-y divide-slate-800 text-xs">
                  {publicInfo.lab_tests.map(lt => (
                    <div key={lt.id} className="py-2.5 flex justify-between">
                      <span className="text-slate-300">{lt.name} <span className="text-slate-500">({lt.sample_type})</span></span>
                      <span className="font-bold text-teal-400">{fmtMoney(lt.price)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <h3 className="font-bold text-white flex items-center gap-2 mb-4">
                  <BedDouble className="w-4 h-4 text-cyan-400" /> Inpatient Ward Daily Rates
                </h3>
                <div className="divide-y divide-slate-800 text-xs">
                  {publicInfo.room_tariffs.map((rm, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between">
                      <span className="text-slate-300 uppercase font-semibold">{rm.ward_type} Ward (Floor {rm.floor})</span>
                      <span className="font-bold text-cyan-400">{fmtMoney(rm.daily_rate)} / day</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {authModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-slide-up">
            <div className="flex gap-2 p-1 rounded-xl bg-slate-950 mb-5">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthErr(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${authMode === 'login' ? 'bg-teal-500 text-slate-950' : 'text-slate-400'}`}
              >
                Patient Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setAuthErr(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${authMode === 'register' ? 'bg-teal-500 text-slate-950' : 'text-slate-400'}`}
              >
                New / Activate Account
              </button>
            </div>

            <form onSubmit={handleCustomerAuth} className="space-y-3.5 text-sm">
              {authMode === 'login' ? (
                <>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Phone Number or Patient ID (e.g. P-000123)</label>
                    <input
                      required
                      value={authForm.identifier}
                      onChange={e => setAuthForm({ ...authForm, identifier: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Password</label>
                    <input
                      required
                      type="password"
                      value={authForm.password}
                      onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                    <input
                      required
                      placeholder="e.g., Sok Dara"
                      value={authForm.full_name}
                      onChange={e => setAuthForm({ ...authForm, full_name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Sex</label>
                      <select
                        value={authForm.sex}
                        onChange={e => setAuthForm({ ...authForm, sex: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Date of Birth</label>
                      <input
                        required
                        type="date"
                        value={authForm.date_of_birth}
                        onChange={e => setAuthForm({ ...authForm, date_of_birth: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Phone Number (Links existing hospital record if registered)</label>
                    <input
                      required
                      placeholder="+855 12 345 678"
                      value={authForm.phone}
                      onChange={e => setAuthForm({ ...authForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Create Password (min 6 characters)</label>
                    <input
                      required
                      type="password"
                      value={authForm.password}
                      onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </>
              )}

              {authErr && <div className="p-2.5 rounded-lg bg-rose-500/20 text-rose-300 text-xs">{authErr}</div>}

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setAuthModal(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold">
                  Close
                </button>
                <button type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold">
                  {authMode === 'login' ? 'Sign In' : 'Create Portal Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

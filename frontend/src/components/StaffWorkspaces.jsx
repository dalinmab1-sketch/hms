import React, { useState } from 'react';
import {
  AlertTriangle, CheckCircle2, FilePlus2, FlaskConical, Pill, Plus,
  ShieldCheck, Stethoscope, Unlock, UserPlus
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { apiRequest } from '../api';
import VirtualBedMap from './VirtualBedMap';

const COLORS = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#10b981'];

const Badge = ({ text, tone = 'slate' }) => {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-rose-100 text-rose-700',
    blue: 'bg-sky-100 text-sky-700'
  };
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${tones[tone] || tones.slate}`}>{text}</span>;
};

export default function StaffWorkspaces({
  tab, user, token, fmtMoney, notify, loadAll,
  summary, patients, doctors, appointments, visits, labTests, labOrders,
  medicines, prescriptions, alerts, rooms, invoices, claims, expenses, usersList, auditLogs
}) {
  const [newPatient, setNewPatient] = useState({ full_name: '', sex: 'female', date_of_birth: '1992-03-10', phone: '', category: 'self_pay', allergies: '' });
  const [newApt, setNewApt] = useState({ patient_id: '', doctor_id: '', start_at: '', reason: '' });
  const [activeVisit, setActiveVisit] = useState(null);
  const [visitNotes, setVisitNotes] = useState({ chief_complaint: '', examination: '', treatment_plan: '', bp: '120/80', temp: '36.8' });
  const [diagText, setDiagText] = useState('');
  const [rxForm, setRxForm] = useState({ medicine_id: '', dose: '500 mg', frequency: '3x daily', duration_days: 5, quantity: 15 });
  const [labOrderForm, setLabOrderForm] = useState({ test_id: '', priority: 'routine' });
  const [labResultModal, setLabResultModal] = useState(null);
  const [labResultInput, setLabResultInput] = useState({ test_id: '', value: '' });
  const [otcForm, setOtcForm] = useState({ medicine_id: '', patient_id: '', quantity: 5 });
  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'cash', reference: '' });
  const [newExpense, setNewExpense] = useState({ category: 'utilities', description: '', amount: '', expense_date: new Date().toISOString().slice(0, 10) });
  const [newStaff, setNewStaff] = useState({ username: '', full_name: '', password: '', role_code: 'NUR', department: 'General Ward' });

  const createPatient = async (e) => {
    e.preventDefault();
    try {
      const allergyArr = newPatient.allergies.split(',').map(s => s.trim()).filter(Boolean);
      const res = await apiRequest('/patients', {
        method: 'POST',
        token,
        body: { ...newPatient, allergies: allergyArr }
      });
      notify(`Registered ${res.full_name} (${res.patient_no})`);
      setNewPatient({ full_name: '', sex: 'female', date_of_birth: '1992-03-10', phone: '', category: 'self_pay', allergies: '' });
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const bookAppointment = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: {
          patient_id: newApt.patient_id || patients[0]?.id,
          doctor_id: newApt.doctor_id || doctors[0]?.id,
          start_at: new Date(newApt.start_at).toISOString(),
          reason: newApt.reason
        }
      });
      notify('Appointment booked!');
      setNewApt({ patient_id: '', doctor_id: '', start_at: '', reason: '' });
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const checkInAppointment = async (aptId) => {
    try {
      const updated = await apiRequest(`/appointments/${aptId}/check-in`, { method: 'POST', token });
      notify(`Checked in! Queue #${updated.queue_no}`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const startVisitFromApt = async (apt) => {
    try {
      const v = await apiRequest('/visits', {
        method: 'POST',
        token,
        body: { patient_id: apt.patient_id, doctor_id: apt.doctor_id, appointment_id: apt.id, chief_complaint: apt.reason }
      });
      setActiveVisit({ ...v, patient_name: apt.patient_name, patient_no: apt.patient_no, allergies: apt.allergies });
      setVisitNotes({ chief_complaint: apt.reason || '', examination: '', treatment_plan: '', bp: '120/80', temp: '36.8' });
      notify(`Consultation started for ${apt.patient_name}`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const saveVisitNotes = async () => {
    if (!activeVisit) return;
    try {
      const updated = await apiRequest(`/visits/${activeVisit.id}`, {
        method: 'PATCH',
        token,
        body: {
          chief_complaint: visitNotes.chief_complaint,
          examination: visitNotes.examination,
          treatment_plan: visitNotes.treatment_plan,
          vitals: { bp: visitNotes.bp, temp_c: visitNotes.temp }
        }
      });
      setActiveVisit({ ...activeVisit, ...updated });
      notify('Vitals & clinical notes saved');
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const addDiagnosis = async (e) => {
    e.preventDefault();
    if (!activeVisit || !diagText.trim()) return;
    try {
      const updated = await apiRequest(`/visits/${activeVisit.id}/diagnoses`, {
        method: 'POST',
        token,
        body: { description: diagText }
      });
      setActiveVisit({ ...activeVisit, diagnoses: updated.diagnoses });
      setDiagText('');
      notify('Diagnosis recorded');
    } catch (err) {
      notify(err.message);
    }
  };

  const sendPrescription = async (e, overrideAllergy = false) => {
    if (e) e.preventDefault();
    if (!activeVisit) return;
    const medId = rxForm.medicine_id || medicines[0]?.id;
    try {
      await apiRequest(`/visits/${activeVisit.id}/prescriptions`, {
        method: 'POST',
        token,
        body: { items: [{ ...rxForm, medicine_id: medId }], override_allergy: overrideAllergy }
      });
      notify('E-Prescription sent to Pharmacy!');
      loadAll();
    } catch (err) {
      if (err.message.toLowerCase().includes('allergy')) {
        if (window.confirm(`${err.message}\n\nOverride allergy warning and prescribe anyway?`)) {
          return sendPrescription(null, true);
        }
      }
      notify(err.message);
    }
  };

  const orderLabTest = async (e) => {
    e.preventDefault();
    if (!activeVisit) return;
    const tId = labOrderForm.test_id || labTests[0]?.id;
    try {
      await apiRequest('/lab/orders', {
        method: 'POST',
        token,
        body: { patient_id: activeVisit.patient_id, visit_id: activeVisit.id, tests: [tId], priority: labOrderForm.priority }
      });
      notify('Lab order sent to Laboratory!');
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const closeVisitAndBill = async () => {
    if (!activeVisit) return;
    try {
      await apiRequest(`/visits/${activeVisit.id}/close`, { method: 'POST', token });
      notify('Visit closed & Consultation fee auto-posted to Cashier invoice!');
      setActiveVisit(null);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const submitLabResults = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/lab/orders/${labResultModal.id}/results`, {
        method: 'POST',
        token,
        body: { results: [{ test_id: labResultInput.test_id || labResultModal.tests?.[0] || 'lt_glucose', value: labResultInput.value }] }
      });
      notify('Results saved with automatic reference-range flags');
      setLabResultModal(null);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const verifyLabOrder = async (orderId) => {
    try {
      await apiRequest(`/lab/orders/${orderId}/verify`, { method: 'POST', token });
      notify(`Lab order ${orderId} verified, released & auto-billed!`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const dispensePrescription = async (rx) => {
    try {
      const res = await apiRequest('/pharmacy/dispenses', {
        method: 'POST',
        token,
        body: { prescription_id: rx.id, patient_id: rx.patient_id, items: rx.items }
      });
      notify(`FEFO Dispensed Rx ${rx.id} ($${res.total.amount}) — Auto-billed to Cashier!`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const dispenseOtc = async (e) => {
    e.preventDefault();
    const medId = otcForm.medicine_id || medicines[0]?.id;
    try {
      const res = await apiRequest('/pharmacy/dispenses', {
        method: 'POST',
        token,
        body: {
          patient_id: otcForm.patient_id || null,
          items: [{ medicine_id: medId, quantity: Number(otcForm.quantity) }]
        }
      });
      notify(`FEFO Dispensed! Batch ${res.items[0].batch_no} ($${res.total.amount})`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/payments', {
        method: 'POST',
        token,
        headers: { 'Idempotency-Key': `pay_${payModal.id}_${Date.now()}` },
        body: { invoice_id: payModal.id, method: payForm.method, amount: Number(payForm.amount).toFixed(2), reference: payForm.reference }
      });
      notify(`Payment of ${fmtMoney(payForm.amount)} recorded!`);
      setPayModal(null);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const createExpense = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/expenses', { method: 'POST', token, body: newExpense });
      notify(`Expense recorded (${res.status === 'pending' ? 'Awaiting Manager Approval' : 'Approved'})`);
      setNewExpense({ category: 'utilities', description: '', amount: '', expense_date: new Date().toISOString().slice(0, 10) });
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const approveExpense = async (id) => {
    try {
      await apiRequest(`/expenses/${id}/approve`, { method: 'POST', token });
      notify('Expense approved!');
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const settleClaim = async (id) => {
    try {
      await apiRequest(`/insurance/claims/${id}/settle`, { method: 'POST', token });
      notify('Insurance claim settled!');
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const createStaffUser = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/users', { method: 'POST', token, body: newStaff });
      notify(`Created staff account ${newStaff.username} (${newStaff.role_code})`);
      setNewStaff({ username: '', full_name: '', password: '', role_code: 'NUR', department: 'General Ward' });
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const unlockStaffUser = async (id) => {
    try {
      await apiRequest(`/auth/users/${id}/unlock`, { method: 'POST', token });
      notify('Account unlocked');
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  if (tab === 'dashboard' && summary) {
    const pendingExpenses = expenses.filter(e => e.status === 'pending');
    return (
      <div className="space-y-6 animate-slide-up">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Live Revenue</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{fmtMoney(summary.revenue.total)}</div>
            <div className="text-xs text-emerald-600 mt-1 font-medium">Auto-synced from all departments</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Approved Expenses</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{fmtMoney(summary.expenses.total)}</div>
            <div className="text-xs text-slate-500 mt-1">{pendingExpenses.length} pending approval</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Net Profit</div>
            <div className="text-2xl font-extrabold text-teal-600 mt-1">{fmtMoney(summary.profit)}</div>
            <div className="text-xs text-teal-700 mt-1 font-semibold">{(summary.profit_margin * 100).toFixed(1)}% Margin</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Bed Occupancy</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {summary.operations.occupied_beds} / {summary.operations.total_beds}
            </div>
            <div className="text-xs text-sky-600 mt-1">{summary.operations.total_patients} Registered Patients</div>
          </div>
        </div>

        {user.role === 'MGR' && pendingExpenses.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900 uppercase">Manager Action Required: Expenses Above $2,000</div>
            {pendingExpenses.map(exp => (
              <div key={exp.id} className="flex items-center justify-between bg-white p-3 rounded-xl border border-amber-200 text-xs">
                <span><strong>{exp.description}</strong> ({exp.category}) — <strong>{fmtMoney(exp.amount)}</strong></span>
                <button onClick={() => approveExpense(exp.id)} className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold">
                  Approve Expense
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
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
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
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
      </div>
    );
  }

  if (tab === 'patients') {
    const canRegister = ['REC', 'NUR', 'DOC'].includes(user.role);
    return (
      <div className="space-y-6 animate-slide-up">
        {canRegister && (
          <form onSubmit={createPatient} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-600" /> Register New Patient (EMR)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <input required placeholder="Full Name *" value={newPatient.full_name}
                onChange={e => setNewPatient({ ...newPatient, full_name: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
              <select value={newPatient.sex} onChange={e => setNewPatient({ ...newPatient, sex: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
              <input required type="date" value={newPatient.date_of_birth}
                onChange={e => setNewPatient({ ...newPatient, date_of_birth: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required placeholder="Phone (+855...) *" value={newPatient.phone}
                onChange={e => setNewPatient({ ...newPatient, phone: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
              <select value={newPatient.category} onChange={e => setNewPatient({ ...newPatient, category: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                <option value="self_pay">Self Pay</option>
                <option value="insured">Insured (70% Cov.)</option>
              </select>
              <input placeholder="Allergies (comma-separated)" value={newPatient.allergies}
                onChange={e => setNewPatient({ ...newPatient, allergies: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
              + Save Digital Patient Record
            </button>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-bold text-slate-800">Digital Patient Registry</h2>
            <Badge text={`${patients.length} patients`} tone="blue" />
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
                  <td className="px-4 py-3"><Badge text={p.category} tone={p.category === 'insured' ? 'green' : 'blue'} /></td>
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
      </div>
    );
  }

  if (tab === 'appointments') {
    return (
      <div className="space-y-6 animate-slide-up">
        {user.role === 'REC' && (
          <form onSubmit={bookAppointment} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Front-Desk Appointment Booking</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <select value={newApt.patient_id} onChange={e => setNewApt({ ...newApt, patient_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                {patients.map(p => <option key={p.id} value={p.id}>{p.patient_no} — {p.full_name}</option>)}
              </select>
              <select value={newApt.doctor_id} onChange={e => setNewApt({ ...newApt, doctor_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name} ({d.department})</option>)}
              </select>
              <input required type="datetime-local" value={newApt.start_at}
                onChange={e => setNewApt({ ...newApt, start_at: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
              <input placeholder="Reason for visit" value={newApt.reason}
                onChange={e => setNewApt({ ...newApt, reason: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
              + Book Slot
            </button>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-bold text-slate-800">Appointments & Live Queue (Synced with Customer Portal)</h2>
            <Badge text={`${appointments.length} total`} tone="blue" />
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Queue</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Time</th>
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
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(a.start_at).toLocaleString()}</td>
                  <td className="px-4 py-3"><Badge text={a.status} tone={a.status === 'checked_in' ? 'green' : 'amber'} /></td>
                  <td className="px-4 py-3 flex gap-2">
                    {user.role === 'REC' && a.status === 'booked' && (
                      <button onClick={() => checkInAppointment(a.id)}
                        className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium">
                        Check In & Issue Queue
                      </button>
                    )}
                    {user.role === 'DOC' && (a.status === 'checked_in' || a.status === 'booked') && (
                      <button onClick={() => startVisitFromApt(a)}
                        className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium">
                        Start Consultation
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'consultations') {
    return (
      <div className="space-y-6 animate-slide-up">
        {activeVisit ? (
          <div className="bg-white rounded-2xl border-2 border-teal-500 p-6 shadow-lg space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="text-xs font-bold text-teal-600 uppercase">Active Consultation Room · {activeVisit.id}</div>
                <h2 className="text-lg font-bold text-slate-900">{activeVisit.patient_name} ({activeVisit.patient_no})</h2>
                {(activeVisit.allergies || []).length > 0 && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-rose-700 font-semibold">
                    <AlertTriangle className="w-4 h-4" /> Recorded Allergies: {activeVisit.allergies.join(', ')}
                  </div>
                )}
              </div>
              {user.role === 'DOC' && (
                <button onClick={closeVisitAndBill}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow">
                  Close Visit & Auto-Post Consultation Fee ($10)
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <input placeholder="Blood Pressure (e.g. 120/80)" value={visitNotes.bp}
                onChange={e => setVisitNotes({ ...visitNotes, bp: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
              <input placeholder="Temp °C (e.g. 37.2)" value={visitNotes.temp}
                onChange={e => setVisitNotes({ ...visitNotes, temp: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
              <input placeholder="Chief Complaint" value={visitNotes.chief_complaint}
                onChange={e => setVisitNotes({ ...visitNotes, chief_complaint: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 md:col-span-2" />
              <input placeholder="Physical Examination" value={visitNotes.examination}
                onChange={e => setVisitNotes({ ...visitNotes, examination: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 md:col-span-2" />
              <input placeholder="Treatment Plan" value={visitNotes.treatment_plan}
                onChange={e => setVisitNotes({ ...visitNotes, treatment_plan: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 md:col-span-2" />
            </div>
            <button onClick={saveVisitNotes} className="px-4 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold">
              Save Vitals & Examination
            </button>

            {user.role === 'DOC' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                <form onSubmit={addDiagnosis} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-800">1. Record Diagnosis</div>
                  <input required placeholder="e.g., Acute Upper Respiratory Infection" value={diagText}
                    onChange={e => setDiagText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                  <button type="submit" className="w-full py-2 rounded-lg bg-teal-600 text-white font-semibold">+ Add Diagnosis</button>
                  <div className="space-y-1 pt-1">
                    {(activeVisit.diagnoses || []).map((d, i) => (
                      <div key={i} className="text-teal-800 font-medium">• {d.description}</div>
                    ))}
                  </div>
                </form>

                <form onSubmit={(e) => sendPrescription(e, false)} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-800">2. E-Prescription (Allergy Checked)</div>
                  <select value={rxForm.medicine_id} onChange={e => setRxForm({ ...rxForm, medicine_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
                    {medicines.map(m => <option key={m.id} value={m.id}>{m.name} ({m.strength})</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="Dose (500 mg)" value={rxForm.dose} onChange={e => setRxForm({ ...rxForm, dose: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white" />
                    <input type="number" min="1" placeholder="Qty" value={rxForm.quantity}
                      onChange={e => setRxForm({ ...rxForm, quantity: Number(e.target.value) })}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white" />
                  </div>
                  <button type="submit" className="w-full py-2 rounded-lg bg-sky-600 text-white font-semibold">Send Rx to Pharmacy</button>
                </form>

                <form onSubmit={orderLabTest} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-800">3. Order Laboratory Test</div>
                  <select value={labOrderForm.test_id} onChange={e => setLabOrderForm({ ...labOrderForm, test_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
                    {labTests.map(t => <option key={t.id} value={t.id}>{t.name} ({fmtMoney(t.price)})</option>)}
                  </select>
                  <select value={labOrderForm.priority} onChange={e => setLabOrderForm({ ...labOrderForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
                    <option value="routine">Routine Priority</option>
                    <option value="urgent">Urgent STAT</option>
                  </select>
                  <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white font-semibold">Send Order to Lab</button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 text-xs text-teal-900 flex items-center justify-between">
            <span>Select an active visit below or start a consultation from your Appointments queue.</span>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-bold text-slate-800 flex items-center gap-2"><Stethoscope className="w-4 h-4 text-teal-600" /> Clinical Visits</h2>
            <Badge text={`${visits.length} visits`} tone="blue" />
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Visit ID</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Complaint</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visits.map(v => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{v.id}</td>
                  <td className="px-4 py-3 font-medium">{v.patient_name}</td>
                  <td className="px-4 py-3">{v.doctor_name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{v.chief_complaint || '—'}</td>
                  <td className="px-4 py-3"><Badge text={v.status} tone={v.status === 'closed' ? 'green' : 'amber'} /></td>
                  <td className="px-4 py-3">
                    {v.status === 'open' && (
                      <button onClick={() => setActiveVisit(v)} className="px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-medium">
                        Open Chart
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'laboratory') {
    return (
      <div className="space-y-6 animate-slide-up">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-bold text-slate-800 flex items-center gap-2"><FlaskConical className="w-4 h-4 text-teal-600" /> Laboratory Workbench</h2>
            <Badge text={`${labOrders.length} orders`} tone="blue" />
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Tests</th>
                <th className="px-4 py-3">Results (Auto-Flagged)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {labOrders.map(l => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{l.id}</td>
                  <td className="px-4 py-3 font-medium">{l.patient_name}</td>
                  <td className="px-4 py-3 text-xs font-mono">{(l.tests || []).join(', ')}</td>
                  <td className="px-4 py-3 text-xs">
                    {(l.results || []).length ? l.results.map((r, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <span>{r.test_id}: <strong>{r.value} {r.unit}</strong></span>
                        <Badge text={r.flag || 'normal'} tone={r.flag === 'normal' ? 'green' : 'red'} />
                      </div>
                    )) : <span className="text-slate-400">Pending entry</span>}
                  </td>
                  <td className="px-4 py-3"><Badge text={l.status} tone={l.status === 'verified' ? 'green' : 'amber'} /></td>
                  <td className="px-4 py-3 flex gap-2">
                    {user.role === 'LAB' && l.status !== 'verified' && (
                      <>
                        <button onClick={() => { setLabResultModal(l); setLabResultInput({ test_id: l.tests?.[0] || '', value: '' }); }}
                          className="px-3 py-1 rounded-lg bg-sky-600 text-white text-xs font-medium">
                          Enter Result
                        </button>
                        <button onClick={() => verifyLabOrder(l.id)}
                          className="px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-medium">
                          Verify & Auto-Bill
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {labResultModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
            <form onSubmit={submitLabResults} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-3 shadow-2xl">
              <h3 className="font-bold text-slate-900">Enter Result for {labResultModal.id}</h3>
              <select value={labResultInput.test_id} onChange={e => setLabResultInput({ ...labResultInput, test_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs">
                {(labResultModal.tests || []).map(tid => <option key={tid} value={tid}>{tid}</option>)}
              </select>
              <input required placeholder="Measured numeric value (e.g. 7.8)" value={labResultInput.value}
                onChange={e => setLabResultInput({ ...labResultInput, value: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <div className="flex gap-2">
                <button type="button" onClick={() => setLabResultModal(null)} className="flex-1 py-2 rounded-lg bg-slate-100 text-xs">Cancel</button>
                <button type="submit" className="flex-1 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold">Save Result</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (tab === 'pharmacy') {
    const pendingRx = prescriptions.filter(r => r.status === 'pending');
    return (
      <div className="space-y-6 animate-slide-up">
        {(alerts.low_stock?.length > 0 || alerts.near_expiry?.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs">
              <div className="font-bold text-amber-900 mb-1">Low-Stock Alerts ({alerts.low_stock?.length || 0})</div>
              {(alerts.low_stock || []).map(m => <div key={m.id}>• {m.name}: {m.available_stock} left (Reorder &lt; {m.reorder_level})</div>)}
            </div>
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs">
              <div className="font-bold text-rose-900 mb-1">90-Day Expiry Watch ({alerts.near_expiry?.length || 0})</div>
              {(alerts.near_expiry || []).map(b => <div key={b.id}>• {b.medicine_name} (Batch {b.batch_no}): expires {String(b.expiry_date).slice(0, 10)}</div>)}
            </div>
          </div>
        )}

        {pendingRx.length > 0 && (
          <div className="bg-white rounded-2xl border-2 border-teal-500/40 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Pill className="w-4 h-4 text-teal-600" /> Doctor E-Prescriptions Queue ({pendingRx.length})
            </h3>
            {pendingRx.map(rx => (
              <div key={rx.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{rx.patient_name} ({rx.patient_no}) · Prescribed by {rx.doctor_name}</div>
                  <div className="text-slate-600 mt-0.5">
                    {(rx.items || []).map((i, idx) => `${i.medicine_name} x${i.quantity} (${i.dose})`).join(', ')}
                  </div>
                </div>
                {user.role === 'PHA' && (
                  <button onClick={() => dispensePrescription(rx)}
                    className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold">
                    FEFO Fill & Auto-Bill
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {user.role === 'PHA' && (
          <form onSubmit={dispenseOtc} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Medicine</label>
              <select value={otcForm.medicine_id} onChange={e => setOtcForm({ ...otcForm, medicine_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                {medicines.map(m => <option key={m.id} value={m.id}>{m.name} ({m.available_stock} avail)</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Patient (Optional for OTC)</label>
              <select value={otcForm.patient_id} onChange={e => setOtcForm({ ...otcForm, patient_id: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                <option value="">Walk-in OTC Cash Sale</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.patient_no} — {p.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Quantity</label>
              <input type="number" min="1" value={otcForm.quantity}
                onChange={e => setOtcForm({ ...otcForm, quantity: e.target.value })}
                className="w-24 px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold">
              FEFO Dispense
            </button>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Medicine</th>
                <th className="px-4 py-3">Strength</th>
                <th className="px-4 py-3">Valid Stock</th>
                <th className="px-4 py-3">Earliest Expiry (FEFO)</th>
                <th className="px-4 py-3">Unit Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {medicines.map(m => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{m.name} <span className="text-xs text-slate-400">({m.generic_name})</span></td>
                  <td className="px-4 py-3 text-slate-600">{m.strength} {m.form}</td>
                  <td className="px-4 py-3"><Badge text={`${m.available_stock} ${m.unit}`} tone={m.available_stock < m.reorder_level ? 'amber' : 'green'} /></td>
                  <td className="px-4 py-3 font-mono text-xs">{m.earliest_expiry ? String(m.earliest_expiry).slice(0, 10) : 'None'}</td>
                  <td className="px-4 py-3 font-medium">{fmtMoney(m.selling_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'rooms') {
    return (
      <VirtualBedMap
        rooms={rooms}
        patients={patients}
        doctors={doctors}
        userRole={user.role}
        token={token}
        fmtMoney={fmtMoney}
        onRefresh={loadAll}
        notify={notify}
      />
    );
  }

  if (tab === 'billing') {
    return (
      <div className="space-y-6 animate-slide-up">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-bold text-slate-800">Unified Patient Invoices & Cashier POS</h2>
            <Badge text={`${invoices.length} invoices`} tone="blue" />
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Patient & Line Items</th>
                <th className="px-4 py-3">Total / Ins.</th>
                <th className="px-4 py-3">Balance Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-bold">{inv.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{inv.patient_name}</div>
                    <div className="text-xs text-slate-500">
                      {(inv.items || []).map(it => `${it.description} ($${it.amount})`).join(' · ') || 'No items'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>Total: <strong>{fmtMoney(inv.total)}</strong></div>
                    {Number(inv.insurance_portion) > 0 && <div className="text-sky-600">Insurer: {fmtMoney(inv.insurance_portion)}</div>}
                  </td>
                  <td className="px-4 py-3 font-bold text-rose-700">{fmtMoney(inv.balance)}</td>
                  <td className="px-4 py-3"><Badge text={inv.status} tone={inv.status === 'paid' ? 'green' : 'amber'} /></td>
                  <td className="px-4 py-3">
                    {user.role === 'CSH' && Number(inv.balance) > 0 && inv.status !== 'void' && (
                      <button
                        onClick={() => { setPayModal(inv); setPayForm({ amount: Number(inv.balance).toFixed(2), method: 'cash', reference: '' }); }}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                      >
                        Record Payment
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {claims.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">Insurance Claims Ledger</div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Claim ID</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Insurer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {claims.map(c => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-mono text-xs">{c.id}</td>
                    <td className="px-4 py-3">{c.patient_name}</td>
                    <td className="px-4 py-3 text-xs">{c.provider_name} ({c.plan_name})</td>
                    <td className="px-4 py-3 font-bold">{fmtMoney(c.amount)}</td>
                    <td className="px-4 py-3"><Badge text={c.status} tone={c.status === 'paid' ? 'green' : 'amber'} /></td>
                    <td className="px-4 py-3">
                      {user.role === 'ACC' && c.status !== 'paid' && (
                        <button onClick={() => settleClaim(c.id)} className="px-3 py-1 rounded-lg bg-sky-600 text-white text-xs font-medium">
                          Settle Claim
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {payModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
            <form onSubmit={submitPayment} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-3 shadow-2xl">
              <h3 className="font-bold text-slate-900">Record Payment · {payModal.id}</h3>
              <p className="text-xs text-slate-500">Patient: {payModal.patient_name} · Remaining: {fmtMoney(payModal.balance)}</p>
              <select value={payForm.method} onChange={e => setPayForm({ ...payForm, method: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs">
                <option value="cash">Cash (USD)</option>
                <option value="qr">KHQR / ABA QR</option>
                <option value="card">Credit / Debit Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
              <input required type="number" step="0.01" max={payModal.balance} value={payForm.amount}
                onChange={e => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <input placeholder="Reference / Receipt note" value={payForm.reference}
                onChange={e => setPayForm({ ...payForm, reference: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <div className="flex gap-2">
                <button type="button" onClick={() => setPayModal(null)} className="flex-1 py-2 rounded-lg bg-slate-100 text-xs">Cancel</button>
                <button type="submit" className="flex-1 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold">Confirm Payment</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (tab === 'finance') {
    return (
      <div className="space-y-6 animate-slide-up">
        {user.role === 'ACC' && (
          <form onSubmit={createExpense} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Category</label>
              <select value={newExpense.category} onChange={e => setNewExpense({ ...newExpense, category: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                <option value="salaries">Salaries</option>
                <option value="medicine_equipment">Medicine & Equipment</option>
                <option value="utilities">Electricity & Water</option>
                <option value="building">Building Maintenance</option>
                <option value="technology">Technology & HMS</option>
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block font-semibold text-slate-600 mb-1">Description</label>
              <input required placeholder="e.g., December Generator Fuel" value={newExpense.description}
                onChange={e => setNewExpense({ ...newExpense, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Amount (USD)</label>
              <input required type="number" step="0.01" placeholder="250.00" value={newExpense.amount}
                onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })}
                className="w-28 px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Date</label>
              <input required type="date" value={newExpense.expense_date}
                onChange={e => setNewExpense({ ...newExpense, expense_date: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold flex items-center gap-1">
              <FilePlus2 className="w-3.5 h-3.5" /> Record Expense
            </button>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map(exp => (
                <tr key={exp.id}>
                  <td className="px-4 py-3 font-mono text-xs">{exp.id}</td>
                  <td className="px-4 py-3"><Badge text={exp.category} tone="blue" /></td>
                  <td className="px-4 py-3 font-medium">{exp.description}</td>
                  <td className="px-4 py-3 font-bold">{fmtMoney(exp.amount)}</td>
                  <td className="px-4 py-3 text-xs">{String(exp.expense_date).slice(0, 10)}</td>
                  <td className="px-4 py-3"><Badge text={exp.status} tone={exp.status === 'approved' ? 'green' : 'amber'} /></td>
                  <td className="px-4 py-3">
                    {user.role === 'MGR' && exp.status === 'pending' && (
                      <button onClick={() => approveExpense(exp.id)} className="px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-medium">
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'admin') {
    return (
      <div className="space-y-6 animate-slide-up">
        {user.role === 'ADM' && (
          <form onSubmit={createStaffUser} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Username</label>
              <input required placeholder="dr.dara" value={newStaff.username}
                onChange={e => setNewStaff({ ...newStaff, username: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Full Name</label>
              <input required placeholder="Dr. Dara" value={newStaff.full_name}
                onChange={e => setNewStaff({ ...newStaff, full_name: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Password</label>
              <input required type="password" placeholder="Hms@2026" value={newStaff.password}
                onChange={e => setNewStaff({ ...newStaff, password: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Role</label>
              <select value={newStaff.role_code} onChange={e => setNewStaff({ ...newStaff, role_code: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300">
                {['ADM', 'MGR', 'DOC', 'NUR', 'REC', 'PHA', 'LAB', 'CSH', 'ACC'].map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Department</label>
              <input value={newStaff.department} onChange={e => setNewStaff({ ...newStaff, department: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 text-white font-semibold flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Create Staff Account
            </button>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" /> Staff Users & Role Matrix
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usersList.map(u => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">{u.username}</td>
                  <td className="px-4 py-3">{u.full_name}</td>
                  <td className="px-4 py-3"><Badge text={u.role_code} tone="blue" /></td>
                  <td className="px-4 py-3 text-xs">{u.department}</td>
                  <td className="px-4 py-3">
                    <Badge text={u.is_locked ? 'LOCKED' : u.is_active ? 'Active' : 'Inactive'} tone={u.is_locked ? 'red' : 'green'} />
                  </td>
                  <td className="px-4 py-3">
                    {user.role === 'ADM' && u.is_locked && (
                      <button onClick={() => unlockStaffUser(u.id)} className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs flex items-center gap-1">
                        <Unlock className="w-3 h-3" /> Unlock
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">Immutable Audit Trail (Latest 100)</div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
            {auditLogs.map(log => (
              <div key={log.id} className="px-4 py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800">{log.user_name || 'Customer/System'}</span>{' '}
                  <span className="text-teal-700 font-mono">{log.action}</span> on <span className="font-mono">{log.entity} ({log.entity_id})</span>
                </div>
                <span className="text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

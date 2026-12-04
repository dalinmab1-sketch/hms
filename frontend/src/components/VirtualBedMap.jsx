import React, { useState } from 'react';
import { BedDouble, CheckCircle2, HeartPulse, PlusCircle, ShieldAlert, UserCheck, X } from 'lucide-react';
import { apiRequest } from '../api';

export default function VirtualBedMap({ rooms, patients, doctors, userRole, token, fmtMoney, onRefresh, notify }) {
  const [selectedBed, setSelectedBed] = useState(null);
  const [admitForm, setAdmitForm] = useState({ patient_id: '', doctor_id: '', reason: '' });
  const [dischargeSummary, setDischargeSummary] = useState('Discharged in stable condition');
  const [busy, setBusy] = useState(false);

  const canAdmit = ['REC', 'DOC', 'NUR'].includes(userRole);
  const canDischarge = userRole === 'DOC';

  const floors = [...new Set(rooms.map(r => r.floor))].sort((a, b) => a - b);

  const openBedModal = (bed) => {
    setSelectedBed(bed);
    setAdmitForm({
      patient_id: patients[0]?.id || '',
      doctor_id: doctors[0]?.id || '',
      reason: ''
    });
  };

  const handleAdmit = async (e) => {
    e.preventDefault();
    if (!admitForm.patient_id) return;
    setBusy(true);
    try {
      await apiRequest('/admissions', {
        method: 'POST',
        token,
        body: {
          patient_id: admitForm.patient_id,
          bed_id: selectedBed.bed_id,
          doctor_id: admitForm.doctor_id,
          reason: admitForm.reason
        }
      });
      notify(`Patient admitted to Bed ${selectedBed.bed_code}`);
      setSelectedBed(null);
      onRefresh();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDischarge = async () => {
    if (!selectedBed?.admission_id) return;
    setBusy(true);
    try {
      const res = await apiRequest(`/admissions/${selectedBed.admission_id}/discharge`, {
        method: 'POST',
        token,
        body: { discharge_summary: dischargeSummary }
      });
      notify(`Discharged (${res.days}d) · Auto-billed ${fmtMoney(res.room_charge.amount)}`);
      setSelectedBed(null);
      onRefresh();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  };

  const occupiedCount = rooms.filter(r => r.bed_status === 'occupied').length;

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="bg-slate-900 text-white rounded-2xl p-6 relative overflow-hidden border border-slate-800 shadow-lg">
        <div className="absolute inset-0 bg-medical-grid opacity-40 pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider mb-1">
              <HeartPulse className="w-4 h-4" /> Virtual Ward Digital Twin
            </div>
            <h2 className="text-xl font-bold">Live Hospital Floor & Bed Telemetry</h2>
            <p className="text-xs text-slate-400 mt-0.5">Click any virtual bed unit to admit, inspect stay charges, or discharge & auto-bill</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2 bg-slate-800/90 px-3.5 py-2 rounded-xl border border-slate-700">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span>Available: <strong>{rooms.length - occupiedCount}</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/90 px-3.5 py-2 rounded-xl border border-slate-700">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              <span>Occupied: <strong>{occupiedCount}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {floors.map(floor => (
        <div key={floor} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm">Floor {floor} · Inpatient Wing</h3>
            <span className="text-xs text-slate-500">{rooms.filter(r => r.floor === floor).length} Bed Units</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {rooms.filter(r => r.floor === floor).map(bed => {
              const isOcc = bed.bed_status === 'occupied';
              const isIcu = bed.ward_type?.toLowerCase() === 'icu';
              return (
                <button
                  key={bed.bed_id}
                  type="button"
                  onClick={() => openBedModal(bed)}
                  className={`text-left p-4 rounded-xl border-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${
                    isOcc
                      ? 'bg-gradient-to-br from-rose-50 to-white border-rose-300'
                      : isIcu
                        ? 'bg-gradient-to-br from-sky-50 to-white border-sky-200 hover:border-teal-400'
                        : 'bg-gradient-to-br from-emerald-50/50 to-white border-emerald-200 hover:border-teal-500'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-2 rounded-lg ${isOcc ? 'bg-rose-100 text-rose-600' : 'bg-teal-100 text-teal-700'}`}>
                        <BedDouble className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{bed.bed_code}</div>
                        <div className="text-[11px] uppercase font-semibold text-slate-500">Room {bed.room_no} · {bed.ward_type}</div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isOcc ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {bed.bed_status}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-teal-700 mt-2">{fmtMoney(bed.daily_rate)} <span className="font-normal text-slate-400">/ day</span></div>

                  {isOcc ? (
                    <div className="mt-3 pt-2.5 border-t border-rose-200/70">
                      <div className="text-xs font-semibold text-slate-800 truncate">{bed.patient_name}</div>
                      <div className="text-[11px] text-slate-500">
                        Admitted: {bed.admitted_at ? new Date(bed.admitted_at).toLocaleDateString() : 'Active'}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-teal-600 font-medium flex items-center gap-1">
                      <PlusCircle className="w-3.5 h-3.5" /> Ready for Admission
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {selectedBed && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-slide-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="font-bold text-slate-900">Bed {selectedBed.bed_code} · {selectedBed.ward_type.toUpperCase()}</h3>
                <p className="text-xs text-slate-500">Floor {selectedBed.floor} · {fmtMoney(selectedBed.daily_rate)} / day</p>
              </div>
              <button onClick={() => setSelectedBed(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedBed.bed_status === 'occupied' ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
                  <div className="font-bold text-rose-900 text-sm">{selectedBed.patient_name}</div>
                  <div className="text-rose-700">Admission ID: <span className="font-mono">{selectedBed.admission_id}</span></div>
                  <div className="text-rose-700">Admitted: {new Date(selectedBed.admitted_at).toLocaleString()}</div>
                </div>

                {canDischarge ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Discharge Summary</label>
                      <textarea
                        rows={2}
                        value={dischargeSummary}
                        onChange={e => setDischargeSummary(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <button
                      disabled={busy}
                      onClick={handleDischarge}
                      className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {busy ? 'Processing...' : 'Discharge Patient & Auto-Bill Room'}
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-50 text-amber-800 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Only an attending Doctor (`DOC`) can authorize inpatient discharge.
                  </div>
                )}
              </div>
            ) : canAdmit ? (
              <form onSubmit={handleAdmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Select Patient</label>
                  <select
                    required
                    value={admitForm.patient_id}
                    onChange={e => setAdmitForm({ ...admitForm, patient_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.patient_no} — {p.full_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Attending Doctor</label>
                  <select
                    value={admitForm.doctor_id}
                    onChange={e => setAdmitForm({ ...admitForm, doctor_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.full_name} ({d.department})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Admission Reason</label>
                  <input
                    required
                    placeholder="e.g., Post-operative monitoring"
                    value={admitForm.reason}
                    onChange={e => setAdmitForm({ ...admitForm, reason: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <button
                  disabled={busy}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  {busy ? 'Admitting...' : `Confirm Admission to ${selectedBed.bed_code}`}
                </button>
              </form>
            ) : (
              <div className="p-3 rounded-lg bg-slate-100 text-slate-600 text-xs">
                Your role does not have permission to admit patients.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

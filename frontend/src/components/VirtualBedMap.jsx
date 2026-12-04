import React, { useState } from 'react';
import {
  ArrowRightLeft, BedDouble, CheckCircle2, Clock, HeartPulse,
  PlusCircle, ShieldAlert, UserCheck, X, XCircle
} from 'lucide-react';
import { apiRequest } from '../api';

export default function VirtualBedMap({ rooms, patients, doctors, userRole, token, fmtMoney, onRefresh, notify }) {
  const [selectedBed, setSelectedBed] = useState(null);
  const [admitForm, setAdmitForm] = useState({ patient_id: '', doctor_id: '', reason: '', expected_days: 1 });
  const [transferBedId, setTransferBedId] = useState('');
  const [dischargeSummary, setDischargeSummary] = useState('Discharged in stable condition');
  const [busy, setBusy] = useState(false);

  const canAdmitOrConfirm = ['REC', 'DOC', 'NUR'].includes(userRole);
  const canTransfer = ['NUR', 'DOC'].includes(userRole);
  const canDischarge = userRole === 'DOC';

  const floors = [...new Set(rooms.map(r => r.floor))].sort((a, b) => a - b);
  const availableBeds = rooms.filter(r => r.bed_status === 'available');

  const openBedModal = (bed) => {
    setSelectedBed(bed);
    setAdmitForm({
      patient_id: patients[0]?.id || '',
      doctor_id: doctors[0]?.id || '',
      reason: '',
      expected_days: 1
    });
    setTransferBedId(availableBeds[0]?.bed_id || '');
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
          reason: admitForm.reason,
          expected_days: Number(admitForm.expected_days) || 1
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

  const handleConfirmCheckin = async () => {
    if (!selectedBed?.admission_id) return;
    setBusy(true);
    try {
      await apiRequest(`/admissions/${selectedBed.admission_id}/confirm-checkin`, { method: 'POST', token });
      notify(`Checked in ${selectedBed.patient_name} to Bed ${selectedBed.bed_code}!`);
      setSelectedBed(null);
      onRefresh();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!selectedBed?.admission_id) return;
    setBusy(true);
    try {
      await apiRequest(`/admissions/${selectedBed.admission_id}/cancel`, { method: 'POST', token });
      notify(`Reservation on Bed ${selectedBed.bed_code} cancelled.`);
      setSelectedBed(null);
      onRefresh();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!selectedBed?.admission_id || !transferBedId) return;
    setBusy(true);
    try {
      await apiRequest(`/admissions/${selectedBed.admission_id}/transfer`, {
        method: 'POST',
        token,
        body: { target_bed_id: transferBedId }
      });
      notify(`Patient transferred to new bed!`);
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
  const reservedCount = rooms.filter(r => r.bed_status === 'reserved').length;

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="bg-gradient-to-r from-teal-700 via-teal-600 to-sky-700 text-white rounded-2xl p-6 relative overflow-hidden shadow-md">
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-teal-100 text-xs font-bold uppercase tracking-wider mb-1">
              <HeartPulse className="w-4 h-4" /> Virtual Ward & Bed Management
            </div>
            <h2 className="text-xl font-bold">Live Hospital Floor & Bed Telemetry</h2>
            <p className="text-xs text-teal-100 mt-0.5">Synced with Customer Room Bookings · Click any bed to admit, confirm check-in, transfer, or discharge</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur px-3.5 py-2 rounded-xl">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
              <span>Available: <strong>{availableBeds.length}</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur px-3.5 py-2 rounded-xl">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span>Online Reserved: <strong>{reservedCount}</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur px-3.5 py-2 rounded-xl">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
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
              const isRes = bed.bed_status === 'reserved';
              const isIcu = bed.ward_type?.toLowerCase() === 'icu';
              return (
                <button
                  key={bed.bed_id}
                  type="button"
                  onClick={() => openBedModal(bed)}
                  className={`text-left p-4 rounded-xl border-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${
                    isOcc
                      ? 'bg-gradient-to-br from-rose-50 to-white border-rose-300'
                      : isRes
                        ? 'bg-gradient-to-br from-amber-50 to-white border-amber-300'
                        : isIcu
                          ? 'bg-gradient-to-br from-sky-50 to-white border-sky-200 hover:border-teal-400'
                          : 'bg-gradient-to-br from-emerald-50/50 to-white border-emerald-200 hover:border-teal-500'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-2 rounded-lg ${
                        isOcc ? 'bg-rose-100 text-rose-600' : isRes ? 'bg-amber-100 text-amber-700' : 'bg-teal-100 text-teal-700'
                      }`}>
                        <BedDouble className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{bed.bed_code}</div>
                        <div className="text-[11px] uppercase font-semibold text-slate-500">Room {bed.room_no} · {bed.ward_type}</div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isOcc ? 'bg-rose-100 text-rose-700' : isRes ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {bed.bed_status}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-teal-700 mt-2">{fmtMoney(bed.daily_rate)} <span className="font-normal text-slate-400">/ day</span></div>

                  {isOcc ? (
                    <div className="mt-3 pt-2.5 border-t border-rose-200/70 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-800 truncate">{bed.patient_name} <span className="text-slate-400 font-normal">({bed.patient_no})</span></div>
                      <div className="text-[11px] text-rose-700 font-medium">
                        Stay: {bed.accrued_days}d · Accrued: {fmtMoney(bed.accrued_charge)}
                      </div>
                    </div>
                  ) : isRes ? (
                    <div className="mt-3 pt-2.5 border-t border-amber-200/70 space-y-0.5">
                      <div className="text-xs font-semibold text-amber-900 truncate">{bed.patient_name} ({bed.patient_no})</div>
                      <div className="text-[11px] text-amber-700 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Portal Booking ({bed.expected_days}d)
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
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-slide-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="font-bold text-slate-900">Bed {selectedBed.bed_code} · {selectedBed.ward_type.toUpperCase()}</h3>
                <p className="text-xs text-slate-500">Room {selectedBed.room_no} · Floor {selectedBed.floor} · {fmtMoney(selectedBed.daily_rate)} / day</p>
              </div>
              <button onClick={() => setSelectedBed(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedBed.bed_status === 'reserved' ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                  <div className="font-bold text-amber-900 text-sm">{selectedBed.patient_name} ({selectedBed.patient_no})</div>
                  <div className="text-amber-800">Phone: {selectedBed.patient_phone} · Stay: {selectedBed.expected_days} day(s)</div>
                  <div className="text-amber-800">Reason: {selectedBed.reason || 'Online Portal Reservation'}</div>
                </div>
                {canAdmitOrConfirm ? (
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={handleCancelReservation}
                      className="flex-1 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs flex items-center justify-center gap-1.5">
                      <XCircle className="w-4 h-4" /> Cancel Booking
                    </button>
                    <button disabled={busy} onClick={handleConfirmCheckin}
                      className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5">
                      <UserCheck className="w-4 h-4" /> Confirm Check-In
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">Reception, Nurse, or Doctor can confirm check-in.</div>
                )}
              </div>
            ) : selectedBed.bed_status === 'occupied' ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
                  <div className="font-bold text-rose-900 text-sm">{selectedBed.patient_name} ({selectedBed.patient_no})</div>
                  <div className="text-rose-700">Doctor: {selectedBed.doctor_name || 'Assigned'} · Reason: {selectedBed.reason || 'Inpatient Care'}</div>
                  <div className="text-rose-700 font-semibold">
                    Admitted: {new Date(selectedBed.admitted_at).toLocaleString()} ({selectedBed.accrued_days}d · {fmtMoney(selectedBed.accrued_charge)})
                  </div>
                </div>

                {canTransfer && availableBeds.length > 0 && (
                  <form onSubmit={handleTransfer} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="font-bold text-slate-700 flex items-center gap-1.5">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-sky-600" /> Transfer to Another Available Bed
                    </div>
                    <div className="flex gap-2">
                      <select value={transferBedId} onChange={e => setTransferBedId(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white">
                        {availableBeds.map(b => (
                          <option key={b.bed_id} value={b.bed_id}>{b.bed_code} ({b.ward_type.toUpperCase()} - {fmtMoney(b.daily_rate)}/d)</option>
                        ))}
                      </select>
                      <button disabled={busy} type="submit" className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold">
                        Transfer
                      </button>
                    </div>
                  </form>
                )}

                {canDischarge ? (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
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
                      {busy ? 'Processing...' : `Discharge & Auto-Bill (${fmtMoney(selectedBed.accrued_charge)})`}
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-50 text-amber-800 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Only an attending Doctor (`DOC`) can authorize inpatient discharge.
                  </div>
                )}
              </div>
            ) : canAdmitOrConfirm ? (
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
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Attending Doctor</label>
                    <select
                      value={admitForm.doctor_id}
                      onChange={e => setAdmitForm({ ...admitForm, doctor_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    >
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Expected Days</label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={admitForm.expected_days}
                      onChange={e => setAdmitForm({ ...admitForm, expected_days: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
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

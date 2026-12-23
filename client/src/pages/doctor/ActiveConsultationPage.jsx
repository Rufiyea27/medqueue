import { useEffect, useState, useCallback } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  FileText,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ExternalLink,
  BellRing,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';

export default function ActiveConsultationPage() {
  const { id: appointmentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [consultation, setConsultation] = useState(
    location.state?.consultation || location.state?.appointment || null
  );
  const [patient, setPatient] = useState(null);
  const [visitHistory, setVisitHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form state
  const [doctorNotes, setDoctorNotes] = useState('');
  const [prescriptionText, setPrescriptionText] = useState('');
  const [prescriptionUrl, setPrescriptionUrl] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [callNext, setCallNext] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completedData, setCompletedData] = useState(null);

  const loadContext = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let active = consultation;

      // Fallback if user refreshed the URL directly
      if (!active || active._id !== appointmentId) {
        const { data: dash } = await api.get('/doctor/dashboard');
        if (dash.currentConsultation?._id === appointmentId) {
          active = dash.currentConsultation;
        } else {
          const { data: apptsRes } = await api.get('/doctor/appointments', {
            params: { filter: 'today' },
          });
          active = (apptsRes.appointments || []).find(
            (a) => a._id === appointmentId
          );
        }
        if (active) setConsultation(active);
      }

      const patientId =
        typeof active?.patientId === 'object'
          ? active?.patientId?._id
          : active?.patientId;

      if (patientId) {
        const { data: patientRes } = await api.get(
          `/doctor/patients/${patientId}`
        );
        setPatient(patientRes.patient || null);
        setVisitHistory(patientRes.visitHistory || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load consultation details.'
      );
    } finally {
      setLoading(false);
    }
  }, [appointmentId, consultation]);

  useEffect(() => {
    loadContext();
    // Run once per appointmentId change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId]);

  const handleComplete = async (e) => {
    e.preventDefault();
    const numericFee = Number(feeAmount);
    if (Number.isNaN(numericFee) || numericFee < 0) {
      setError('Please enter a valid non-negative consultation fee.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post(
        `/doctor/appointments/${appointmentId}/complete-consultation`,
        {
          doctorNotes: doctorNotes.trim(),
          prescriptionText: prescriptionText.trim(),
          prescriptionUrl: prescriptionUrl.trim(),
          feeAmount: numericFee,
          callNext,
        }
      );
      setCompletedData(data.appointment);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not complete consultation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  if (completedData) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Consultation Completed
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Fee of{' '}
            <span className="font-bold text-slate-900">
              ₹{(completedData.feeAmount || 0).toLocaleString('en-IN')}
            </span>{' '}
            sent to the receptionist desk for collection (status:{' '}
            <span className="font-semibold">Awaiting Payment</span>).
          </p>
          {callNext && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              <BellRing className="h-3.5 w-3.5" />
              Next-patient alert requested
            </p>
          )}
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('/doctor/dashboard')}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Back to Dashboard
            </button>
            <Link
              to="/doctor/appointments"
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Appointments
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/doctor/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        {consultation?.status && <StatusBadge status={consultation.status} />}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Patient Summary & History */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-slate-900">
                    {patient?.name || consultation?.patientName || 'Patient'}
                  </h1>
                  <p className="text-xs text-slate-500">
                    {patient?.age ? `${patient.age} yrs` : '—'} •{' '}
                    {patient?.sex || '—'}
                    {consultation?.queueNumber
                      ? ` • Token #${consultation.queueNumber}`
                      : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
              {patient?.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {patient.phone}
                </p>
              )}
              {patient?.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {patient.address}
                </p>
              )}
              {consultation?.startTime && (
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Slot: {consultation.startTime} (
                  {consultation.visitType === 'VIDEO' ? 'Video' : 'In-Clinic'})
                </p>
              )}
            </div>

            {consultation?.remarks && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                <span className="font-bold">Patient Remarks: </span>
                {consultation.remarks}
              </div>
            )}
          </div>

          {/* Past Visits History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Previous Visits With You ({visitHistory.length})
              </h2>
            </div>

            {visitHistory.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                No previous visit records found with you.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                {visitHistory.map((visit) => (
                  <div
                    key={visit.appointmentId}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs"
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                        <Calendar className="h-3.5 w-3.5 text-teal-600" />
                        {visit.date}
                      </span>
                      <span className="font-semibold text-emerald-700">
                        ₹{(visit.feeAmount || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    {visit.remarks && (
                      <p className="text-slate-600">
                        <span className="font-semibold">Complaint:</span>{' '}
                        {visit.remarks}
                      </p>
                    )}
                    {visit.doctorNotes && (
                      <p className="mt-1 text-slate-700">
                        <span className="font-semibold">Notes:</span>{' '}
                        {visit.doctorNotes}
                      </p>
                    )}
                    {visit.prescriptionText && (
                      <p className="mt-1 rounded-md bg-white px-2 py-1 text-slate-800">
                        <span className="font-semibold text-teal-700">Rx:</span>{' '}
                        {visit.prescriptionText}
                      </p>
                    )}
                    {visit.prescriptionUrl && (
                      <a
                        href={visit.prescriptionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-semibold text-teal-600 hover:underline"
                      >
                        View Prescription File
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Consultation Notes, Rx & Fee Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleComplete}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Clinical Notes & Prescription
              </h2>
              <p className="text-xs text-slate-500">
                Completing sends the fee to the receptionist desk to collect payment.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Doctor Notes / Diagnosis
              </label>
              <textarea
                rows={4}
                required
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                placeholder="Clinical observations, diagnosis, follow-up advice..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Prescription (Rx)
              </label>
              <textarea
                rows={4}
                value={prescriptionText}
                onChange={(e) => setPrescriptionText(e.target.value)}
                placeholder="e.g., Tab. Cetirizine 10mg OD x 5 days after dinner"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Prescription / Report Link (optional)
              </label>
              <input
                type="url"
                value={prescriptionUrl}
                onChange={(e) => setPrescriptionUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 sm:items-end">
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                  Consultation Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  placeholder="600"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
                <input
                  type="checkbox"
                  checked={callNext}
                  onChange={(e) => setCallNext(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span className="text-xs font-semibold text-amber-900">
                  Alert receptionist to call next patient
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? 'Saving Consultation...'
                : callNext
                  ? 'Complete & Call Next Patient'
                  : 'Complete Consultation'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
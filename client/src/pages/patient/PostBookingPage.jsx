import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Calendar,
  RefreshCw,
  XCircle,
  AlertCircle,
  Video,
  Building2,
} from 'lucide-react';
import api from '../../services/api';

const getTodayDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
};

export default function PostBookingPage() {
  const { id: appointmentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(location.state?.appointment || null);
  const [doctor, setDoctor] = useState(location.state?.doctor || null);
  const [loading, setLoading] = useState(!location.state?.appointment);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Reschedule state
  const [showReschedule, setShowReschedule] = useState(false);
  const [newDate, setNewDate] = useState(getTodayDateString());
  const [newVisitType, setNewVisitType] = useState('IN_CLINIC');
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Fallback if user refreshes the page directly
  useEffect(() => {
    if (appointment) return;
    api
      .get(`/appointments/${appointmentId}/queue`)
      .then(({ data }) => {
        setAppointment({
          _id: data.queue.appointmentId,
          doctorId: data.queue.doctorId,
          date: data.queue.date,
          queueNumber: data.queue.yourTokenNumber,
          status: data.queue.status,
        });
        setDoctor({ name: data.queue.doctorName });
      })
      .catch(() => setError('Could not load appointment details.'))
      .finally(() => setLoading(false));
  }, [appointment, appointmentId]);

  // Load slots when Reschedule panel opens or date changes
  useEffect(() => {
    if (!showReschedule || !appointment?.doctorId) return;
    setLoadingSlots(true);
    setSelectedSlot('');
    api
      .get(`/doctors/${appointment.doctorId}/slots`, { params: { date: newDate } })
      .then(({ data }) => setSlots(data.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [showReschedule, newDate, appointment?.doctorId]);

  const handleReschedule = async () => {
    if (!selectedSlot) return;
    setActionLoading(true);
    setError('');
    try {
      const { data } = await api.patch(`/appointments/${appointmentId}/reschedule`, {
        date: newDate,
        startTime: selectedSlot,
        visitType: newVisitType,
      });
      setAppointment((prev) => ({ ...prev, ...data.appointment }));
      setShowReschedule(false);
      setStatusMessage('Appointment rescheduled successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reschedule appointment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this appointment? Your slot will be released.'
    );
    if (!confirmed) return;

    setActionLoading(true);
    setError('');
    try {
      await api.patch(`/appointments/${appointmentId}/cancel`, {
        reason: 'Cancelled by patient',
      });
      setAppointment((prev) => ({ ...prev, status: 'CANCELLED' }));
      setStatusMessage('Appointment cancelled and slot released.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel appointment.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const isCancelled = appointment?.status === 'CANCELLED';

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
              isCancelled ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            {isCancelled ? (
              <XCircle className="h-8 w-8" />
            ) : (
              <CheckCircle2 className="h-8 w-8" />
            )}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isCancelled ? 'Appointment Cancelled' : 'Appointment Confirmed!'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isCancelled
              ? 'This slot has been released.'
              : 'Your slot is locked. Track your live queue turn below.'}
          </p>
        </div>

        {statusMessage && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-sm font-medium text-emerald-700">
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Summary Box */}
        {appointment && (
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Doctor</p>
              <p className="font-semibold text-slate-900">{doctor?.name || 'Assigned Doctor'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Queue Token</p>
              <p className="font-bold text-teal-600">#{appointment.queueNumber || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Date</p>
              <p className="flex items-center gap-1 font-medium text-slate-800">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {appointment.date}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Time & Mode</p>
              <p className="flex items-center gap-1 font-medium text-slate-800">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {appointment.startTime || 'Scheduled'}{' '}
                {appointment.visitType === 'VIDEO' ? '(Video)' : '(In-Clinic)'}
              </p>
            </div>
          </div>
        )}

        {/* 3 Main CTAs */}
        {!isCancelled && (
          <div className="mt-6 flex flex-col gap-3">
            <button
              onClick={() => navigate(`/queue/${appointmentId}`)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
            >
              <Clock className="h-4 w-4" />
              Know Your Queue Number
            </button>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                onClick={() => setShowReschedule((prev) => !prev)}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4 text-teal-600" />
                Reschedule Appointment
              </button>

              <button
                onClick={handleCancel}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              >
                <XCircle className="h-4 w-4" />
                Cancel Appointment
              </button>
            </div>
          </div>
        )}

        {/* Inline Reschedule Panel */}
        {showReschedule && !isCancelled && (
          <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/40 p-4">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Pick a New Date & Slot</h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="date"
                min={getTodayDateString()}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewVisitType('IN_CLINIC')}
                  className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold ${
                    newVisitType === 'IN_CLINIC'
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" /> In-Clinic
                </button>
                <button
                  type="button"
                  onClick={() => setNewVisitType('VIDEO')}
                  className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold ${
                    newVisitType === 'VIDEO'
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" /> Video
                </button>
              </div>
            </div>

            <div className="mt-3">
              {loadingSlots ? (
                <p className="text-xs text-slate-500">Loading slots...</p>
              ) : slots.length === 0 ? (
                <p className="text-xs text-slate-500">No slots available on this date.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {slots.map((s) => (
                    <button
                      key={s.startTime}
                      type="button"
                      disabled={!s.isAvailable}
                      onClick={() => setSelectedSlot(s.startTime)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        !s.isAvailable
                          ? 'cursor-not-allowed bg-slate-100 text-slate-400 line-through'
                          : selectedSlot === s.startTime
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-teal-500'
                      }`}
                    >
                      {s.startTime}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleReschedule}
              disabled={!selectedSlot || actionLoading}
              className="mt-4 w-full rounded-lg bg-teal-600 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {actionLoading ? 'Updating...' : 'Confirm New Slot'}
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link to="/doctors" className="text-xs font-semibold text-teal-600 hover:underline">
            Book another appointment
          </Link>
        </div>
      </div>
    </div>
  );
}
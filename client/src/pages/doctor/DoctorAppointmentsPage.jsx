import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  RefreshCw,
  AlertCircle,
  Stethoscope,
  User,
  Video,
  Building2,
} from 'lucide-react';
import api from '../../services/api';
import useAuth from '../../hooks/useAuth';
import { useSocket } from '../../context/SocketContext';
import StatusBadge, { PatientTagBadge } from '../../components/common/StatusBadge';

const TABS = [
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

const getTodayDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
};

export default function DoctorAppointmentsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const doctorId =
    typeof user?.doctorId === 'object' ? user?.doctorId?._id : user?.doctorId;

  const [filter, setFilter] = useState('today');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/doctor/appointments', {
        params: { filter },
      });
      setAppointments(data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load appointments.'
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Live updates when viewing today's appointments
  useEffect(() => {
    if (!doctorId || filter !== 'today') return;
    const today = getTodayDateString();

    socket.emit('join-queue-room', {
      doctorId,
      date: today,
      role: 'DOCTOR',
    });

    const handleRefresh = () => {
      fetchAppointments();
    };

    socket.on('queue-updated', handleRefresh);
    socket.on('new-walk-in', handleRefresh);
    return () => {
      socket.off('queue-updated', handleRefresh);
      socket.off('new-walk-in', handleRefresh);
    };
  }, [socket, doctorId, filter, fetchAppointments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appointments</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review today&apos;s queue, upcoming schedule, and past visits.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAppointments}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              filter === tab.key
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Date & Slot</th>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3">Tag</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Fee</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-slate-400"
                  >
                    Loading appointments...
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    <Calendar className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    No {filter} appointments found.
                  </td>
                </tr>
              ) : (
                appointments.map((appt) => {
                  const patientId =
                    typeof appt.patientId === 'object'
                      ? appt.patientId?._id
                      : appt.patientId;
                  const canConsult =
                    appt.status === 'IN_CONSULTATION' ||
                    appt.status === 'PRESENT_IN_CLINIC';

                  return (
                    <tr key={appt._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {appt.date}
                        </p>
                        <p className="text-xs text-slate-500">
                          {appt.startTime}
                          {appt.queueNumber ? ` • #${appt.queueNumber}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {appt.patientName || appt.patientId?.name || 'Patient'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                          {appt.visitType === 'VIDEO' ? (
                            <>
                              <Video className="h-3.5 w-3.5 text-blue-600" />
                              Video
                            </>
                          ) : (
                            <>
                              <Building2 className="h-3.5 w-3.5 text-teal-600" />
                              In-Clinic
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <PatientTagBadge
                          tag={appt.patientTag}
                          isWalkIn={Boolean(appt.isWalkIn)}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-700">
                        {appt.feeAmount > 0
                          ? `₹${appt.feeAmount.toLocaleString('en-IN')}`
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-2">
                          {patientId && (
                            <Link
                              to={`/doctor/patients/${patientId}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <User className="h-3.5 w-3.5" />
                              History
                            </Link>
                          )}
                          {canConsult && (
                            <Link
                              to={`/doctor/consultation/${appt._id}`}
                              state={{ appointment: appt }}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <Stethoscope className="h-3.5 w-3.5" />
                              Consult
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
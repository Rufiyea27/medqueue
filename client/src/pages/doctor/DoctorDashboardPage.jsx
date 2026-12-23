import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  Users,
  Activity,
  Stethoscope,
  Calendar,
  ArrowRight,
  RefreshCw,
  Radio,
  BellRing,
  UserCheck,
  Settings,
  AlertCircle,
  CheckCircle2,
  Play,
} from 'lucide-react';
import api from '../../services/api';
import useAuth from '../../hooks/useAuth';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/common/StatusBadge';

const getTodayDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
};

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const navigate = useNavigate();

  const doctorId =
    typeof user?.doctorId === 'object' ? user?.doctorId?._id : user?.doctorId;
  const today = getTodayDateString();

  const [metrics, setMetrics] = useState({
    todayFeesCollected: 0,
    totalFeesCollected: 0,
    todayPatientsTreated: 0,
    totalPatientsTreated: 0,
    activeQueueCount: 0,
  });
  const [currentConsultation, setCurrentConsultation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [alertSent, setAlertSent] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      const { data } = await api.get('/doctor/dashboard');
      setMetrics(
        data.metrics || {
          todayFeesCollected: 0,
          totalFeesCollected: 0,
          todayPatientsTreated: 0,
          totalPatientsTreated: 0,
          activeQueueCount: 0,
        }
      );
      setCurrentConsultation(data.currentConsultation || null);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load doctor dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Real-time room updates with named listeners
  useEffect(() => {
    if (!doctorId) return;

    const joinRoom = () => {
      socket.emit('join-queue-room', {
        doctorId,
        date: today,
        role: 'DOCTOR',
      });
    };

    const handleQueueRefresh = () => {
      fetchDashboard();
    };

    joinRoom();
    socket.on('connect', joinRoom);
    socket.on('queue-updated', handleQueueRefresh);
    socket.on('new-walk-in', handleQueueRefresh);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('queue-updated', handleQueueRefresh);
      socket.off('new-walk-in', handleQueueRefresh);
    };
  }, [socket, doctorId, today, fetchDashboard]);

  const handleCallNextAlert = () => {
    if (!doctorId) return;
    socket.emit('call-next-patient', {
      doctorId,
      date: today,
      completedAppointmentId: null,
      message: `${user?.name || 'Doctor'} is ready for the next patient`,
    });
    setAlertSent('Alert sent to receptionist desk.');
    setTimeout(() => setAlertSent(''), 3500);
  };

  const kpiCards = [
    {
      label: "Today's Fees Collected",
      value: `₹${(metrics.todayFeesCollected || 0).toLocaleString('en-IN')}`,
      sub: `Total: ₹${(metrics.totalFeesCollected || 0).toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Patients Treated Today',
      value: metrics.todayPatientsTreated ?? 0,
      sub: `Lifetime: ${metrics.totalPatientsTreated ?? 0}`,
      icon: Users,
      color: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Active Queue Count',
      value: metrics.activeQueueCount ?? 0,
      sub: 'Waiting & in-cabin',
      icon: Activity,
      color: 'bg-purple-50 text-purple-600',
    },
  ];

  const currentPatientId =
    typeof currentConsultation?.patientId === 'object'
      ? currentConsultation?.patientId?._id
      : currentConsultation?.patientId;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {user?.name || 'Doctor'}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              <Radio
                className={`h-3.5 w-3.5 ${
                  connected
                    ? 'animate-pulse text-emerald-500'
                    : 'text-slate-400'
                }`}
              />
              {connected ? 'Live' : 'Reconnecting...'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Track today&apos;s clinic earnings, active queue, and ongoing consultation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchDashboard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleCallNextAlert}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-600"
          >
            <BellRing className="h-4 w-4" />
            Call Next Patient
          </button>
        </div>
      </div>

      {alertSent && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{alertSent}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {kpiCards.map(({ label, value, sub, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {loading ? '—' : value}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-400">{sub}</p>
          </div>
        ))}
      </div>

      {/* Active Consultation Spotlight */}
      <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              Current Consultation
            </h2>
          </div>
          {currentConsultation && <StatusBadge status="IN_CONSULTATION" />}
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        ) : !currentConsultation ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No patient inside the cabin right now.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Notify the receptionist using &ldquo;Call Next Patient&rdquo; or open a waiting visit from Appointments.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleCallNextAlert}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <BellRing className="h-3.5 w-3.5" />
                Ring Reception Desk
              </button>
              <Link
                to="/doctor/appointments"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Today&apos;s Queue
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-teal-100 bg-teal-50/40 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-teal-600 text-white">
                <span className="text-[9px] font-bold uppercase leading-none">
                  Token
                </span>
                <span className="text-base font-extrabold leading-tight">
                  #{currentConsultation.queueNumber ?? '—'}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {currentConsultation.patientName || 'Patient'}
                </h3>
                <p className="text-xs font-medium text-teal-700">
                  {currentConsultation.visitType === 'VIDEO'
                    ? 'Video Consultation'
                    : 'In-Clinic Visit'}
                </p>
                {currentConsultation.remarks && (
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="font-semibold">Remarks:</span>{' '}
                    {currentConsultation.remarks}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentPatientId && (
                <Link
                  to={`/doctor/patients/${currentPatientId}`}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Past History
                </Link>
              )}
              <button
                type="button"
                onClick={() =>
                  navigate(`/doctor/consultation/${currentConsultation._id}`, {
                    state: { consultation: currentConsultation },
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
              >
                <Play className="h-3.5 w-3.5" />
                Open Consultation
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: 'Appointments',
            desc: 'Today, upcoming & past visits',
            to: '/doctor/appointments',
            icon: Calendar,
          },
          {
            title: 'My Patients',
            desc: 'Search records & visit notes',
            to: '/doctor/patients',
            icon: Users,
          },
          {
            title: 'My Receptionists',
            desc: 'Add desk staff & issue logins',
            to: '/doctor/receptionists',
            icon: UserCheck,
          },
          {
            title: 'Profile & Schedule',
            desc: 'Hours, lunch, half-days & slots',
            to: '/doctor/profile',
            icon: Settings,
          },
        ].map(({ title, desc, to, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-400 hover:shadow-sm"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-teal-600 transition group-hover:bg-teal-600 group-hover:text-white">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-600">
              Open <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
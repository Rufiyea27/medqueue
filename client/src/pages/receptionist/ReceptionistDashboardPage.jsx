import { useEffect, useState, useCallback, useRef } from 'react';
import {
  UserPlus,
  Building2,
  Video,
  BellRing,
  CheckCircle2,
  Clock,
  IndianRupee,
  RefreshCw,
  Radio,
  Volume2,
  VolumeX,
  Stethoscope,
  AlertCircle,
  XCircle,
  X,
  Play,
  UserCheck,
} from 'lucide-react';
import api from '../../services/api';
import useAuth from '../../hooks/useAuth';
import { useSocket } from '../../context/SocketContext';
import StatusBadge, { PatientTagBadge } from '../../components/common/StatusBadge';
import WalkInModal from './WalkInModal';

const getTodayDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
};

const sortChronologically = (list = []) =>
  [...list].sort((a, b) => {
    const timeCmp = (a.startTime || '').localeCompare(b.startTime || '');
    if (timeCmp !== 0) return timeCmp;
    return (a.queueNumber || 0) - (b.queueNumber || 0);
  });

const playAlertChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66]; // A5 -> D6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + idx * 0.16 + 0.35
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.35);
    });
    setTimeout(() => {
      ctx.close?.().catch(() => {});
    }, 1000);
  } catch {
    // Browser may block audio until the user interacts with the page
  }
};

export default function ReceptionistDashboardPage() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const doctorId =
    typeof user?.assignedDoctorId === 'object'
      ? user?.assignedDoctorId?._id
      : user?.assignedDoctorId;

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [data, setData] = useState({
    ongoing: [],
    inClinic: [],
    video: [],
    awaitingPayment: [],
    completed: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState(null);
  const [paymentMethods, setPaymentMethods] = useState({});

  // Modal & Alert state
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [callAlert, setCallAlert] = useState(null);
  const [toast, setToast] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 4000);
  }, []);

  const fetchTodayQueue = useCallback(async () => {
    try {
      const { data: res } = await api.get('/receptionist/appointments/today', {
        params: { date: selectedDate },
      });
      setData({
        ongoing: sortChronologically(res.ongoing),
        inClinic: sortChronologically(res.inClinic),
        video: sortChronologically(res.video),
        awaitingPayment: sortChronologically(res.awaitingPayment),
        completed: sortChronologically(res.completed),
      });
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load clinic queue.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    setLoading(true);
    fetchTodayQueue();
  }, [fetchTodayQueue]);

  // Socket.io room join & named event listeners
  useEffect(() => {
    if (!doctorId || !selectedDate) return;

    const joinRoom = () => {
      socket.emit('join-queue-room', {
        doctorId,
        date: selectedDate,
        role: 'RECEPTIONIST',
      });
    };

    const handleQueueUpdated = () => {
      fetchTodayQueue();
    };

    const handleCallNextPatient = (payload) => {
      setCallAlert({
        message:
          payload?.message || 'Doctor is ready for the next patient.',
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      if (soundEnabledRef.current) {
        playAlertChime();
      }
      fetchTodayQueue();
    };

    const handleNewWalkIn = (payload) => {
      const walkInName = payload?.appointment?.patientName || 'A walk-in patient';
      showToast(`${walkInName} added to the queue.`);
      fetchTodayQueue();
    };

    joinRoom();
    socket.on('connect', joinRoom);
    socket.on('queue-updated', handleQueueUpdated);
    socket.on('call-next-patient', handleCallNextPatient);
    socket.on('new-walk-in', handleNewWalkIn);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('queue-updated', handleQueueUpdated);
      socket.off('call-next-patient', handleCallNextPatient);
      socket.off('new-walk-in', handleNewWalkIn);
    };
  }, [socket, doctorId, selectedDate, fetchTodayQueue, showToast]);

  const handleStatusChange = async (apptId, newStatus, paymentMethod) => {
    setActionId(apptId);
    setError('');
    try {
      const payload = { status: newStatus };
      if (paymentMethod) payload.paymentMethod = paymentMethod;

      await api.patch(`/receptionist/appointments/${apptId}/status`, payload);

      if (newStatus === 'IN_CONSULTATION') {
        setCallAlert(null);
      }
      await fetchTodayQueue();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not update appointment status.'
      );
    } finally {
      setActionId(null);
    }
  };

  const handleCancel = async (apptId, patientName) => {
    const ok = window.confirm(
      `Cancel appointment for ${patientName}? This will release the slot.`
    );
    if (!ok) return;

    setActionId(apptId);
    setError('');
    try {
      await api.patch(`/appointments/${apptId}/cancel`, {
        reason: 'Cancelled by receptionist desk',
      });
      showToast(`Cancelled appointment for ${patientName}.`);
      await fetchTodayQueue();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel appointment.');
    } finally {
      setActionId(null);
    }
  };

  const renderQueueCard = (appt) => {
    const patientName = appt.patientName || appt.patientId?.name || 'Patient';
    const isVideo = appt.visitType === 'VIDEO';
    const isBusy = actionId === appt._id;

    return (
      <div
        key={appt._id}
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-teal-200"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <span className="text-[9px] font-bold uppercase leading-none">
                Token
              </span>
              <span className="text-sm font-extrabold leading-tight">
                #{appt.queueNumber ?? '—'}
              </span>
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {patientName}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {appt.startTime}
                </span>
                <StatusBadge status={appt.status} />
              </div>
              <div className="mt-2">
                <PatientTagBadge
                  tag={appt.patientTag}
                  isWalkIn={Boolean(appt.isWalkIn)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Row */}
        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
          {(appt.status === 'BOOKED' || appt.status === 'PRESENT_IN_CLINIC') && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleCancel(appt._id, patientName)}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}

          {appt.status === 'BOOKED' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleStatusChange(appt._id, 'PRESENT_IN_CLINIC')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {isBusy
                ? 'Updating...'
                : isVideo
                  ? 'Mark Ready'
                  : 'Mark Present'}
            </button>
          )}

          {appt.status === 'PRESENT_IN_CLINIC' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleStatusChange(appt._id, 'IN_CONSULTATION')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {isBusy
                ? 'Updating...'
                : isVideo
                  ? 'Start Call'
                  : 'Send to Cabin'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const kpiCards = [
    {
      label: 'Ongoing',
      count: data.ongoing.length,
      color: 'text-purple-700 bg-purple-50 border-purple-200',
    },
    {
      label: 'In-Clinic Waiting',
      count: data.inClinic.length,
      color: 'text-teal-700 bg-teal-50 border-teal-200',
    },
    {
      label: 'Video Queue',
      count: data.video.length,
      color: 'text-blue-700 bg-blue-50 border-blue-200',
    },
    {
      label: 'Awaiting Payment',
      count: data.awaitingPayment.length,
      color: 'text-orange-700 bg-orange-50 border-orange-200',
    },
    {
      label: 'Completed',
      count: data.completed.length,
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Live Clinic Desk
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
            Manage check-ins, walk-ins, cabin flow, and fee collection in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          />

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title={soundEnabled ? 'Mute alert chime' : 'Unmute alert chime'}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-teal-600" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>

          <button
            type="button"
            onClick={fetchTodayQueue}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setShowWalkIn(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700"
          >
            <UserPlus className="h-4 w-4" />
            Add Walk-In
          </button>
        </div>
      </div>

      {/* Real-Time "Call Next Patient" Alert Banner */}
      {callAlert && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
              <BellRing className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">
                Call Next Patient
              </p>
              <p className="text-xs text-amber-800">
                {callAlert.message}{' '}
                <span className="text-amber-600">• {callAlert.time}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCallAlert(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <X className="h-3.5 w-3.5" />
            Dismiss
          </button>
        </div>
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl border p-4 ${card.color}`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">
              {card.label}
            </p>
            <p className="mt-1 text-2xl font-extrabold">
              {loading ? '—' : card.count}
            </p>
          </div>
        ))}
      </div>

      {/* Ongoing Consultation Section */}
      <section className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-purple-600" />
          <h2 className="text-base font-bold text-slate-900">
            Ongoing Consultation
          </h2>
        </div>

        {loading ? (
          <div className="h-20 animate-pulse rounded-xl bg-white" />
        ) : data.ongoing.length === 0 ? (
          <p className="rounded-xl border border-dashed border-purple-200 bg-white/70 px-4 py-5 text-center text-sm text-slate-500">
            Cabin is currently free. Send the next waiting patient inside when ready.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.ongoing.map((appt) => (
              <div
                key={appt._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-600 text-sm font-extrabold text-white">
                    #{appt.queueNumber ?? '—'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {appt.patientName || appt.patientId?.name || 'Patient'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {appt.startTime} •{' '}
                      {appt.visitType === 'VIDEO'
                        ? 'Video Consultation'
                        : 'In-Clinic Cabin'}
                    </p>
                    <div className="mt-1.5">
                      <PatientTagBadge
                        tag={appt.patientTag}
                        isWalkIn={Boolean(appt.isWalkIn)}
                      />
                    </div>
                  </div>
                </div>
                <StatusBadge status={appt.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Main Split: Physical Visits vs Video Consultations */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* In-Clinic Queue */}
        <section className="rounded-2xl border border-slate-200 bg-slate-100/60 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Physical Visits (In-Clinic)
              </h2>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 shadow-xs">
              {data.inClinic.length}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-xl bg-white"
                />
              ))}
            </div>
          ) : data.inClinic.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
              No in-clinic patients waiting.
            </p>
          ) : (
            <div className="space-y-3">
              {data.inClinic.map(renderQueueCard)}
            </div>
          )}
        </section>

        {/* Video Consultations Queue */}
        <section className="rounded-2xl border border-slate-200 bg-slate-100/60 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                Video Consultations
              </h2>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 shadow-xs">
              {data.video.length}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-xl bg-white"
                />
              ))}
            </div>
          ) : data.video.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
              No video consultations scheduled.
            </p>
          ) : (
            <div className="space-y-3">{data.video.map(renderQueueCard)}</div>
          )}
        </section>
      </div>

      {/* Awaiting Payment Section */}
      <section className="rounded-2xl border border-orange-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-slate-900">
              Awaiting Payment
            </h2>
          </div>
          <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-orange-700">
            {data.awaitingPayment.length} pending
          </span>
        </div>

        {data.awaitingPayment.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-slate-500">
            No pending fee collections right now.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.awaitingPayment.map((appt) => {
              const method = paymentMethods[appt._id] || 'UPI';
              const isBusy = actionId === appt._id;

              return (
                <div
                  key={appt._id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-orange-600">
                        #{appt.queueNumber ?? '—'}
                      </span>
                      <p className="text-sm font-bold text-slate-900">
                        {appt.patientName || appt.patientId?.name || 'Patient'}
                      </p>
                      <PatientTagBadge
                        tag={appt.patientTag}
                        isWalkIn={Boolean(appt.isWalkIn)}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {appt.startTime} • Fee Entered:{' '}
                      <span className="font-bold text-slate-900">
                        ₹{(appt.feeAmount || 0).toLocaleString('en-IN')}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={method}
                      onChange={(e) =>
                        setPaymentMethods((prev) => ({
                          ...prev,
                          [appt._id]: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <option value="UPI">UPI</option>
                      <option value="CASH">Cash</option>
                      <option value="CARD">Card</option>
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleStatusChange(appt._id, 'COMPLETED', method)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isBusy ? 'Completing...' : 'Collect & Complete'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Completed List */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              Completed Today
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
            {data.completed.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Token</th>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Slot & Mode</th>
                <th className="px-5 py-3">Tag</th>
                <th className="px-5 py-3 text-right">Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.completed.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-slate-500"
                  >
                    No completed visits for this date yet.
                  </td>
                </tr>
              ) : (
                data.completed.map((appt) => (
                  <tr key={appt._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-bold text-slate-700">
                      #{appt.queueNumber ?? '—'}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {appt.patientName || appt.patientId?.name || 'Patient'}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {appt.startTime} •{' '}
                      {appt.visitType === 'VIDEO' ? 'Video' : 'In-Clinic'}
                    </td>
                    <td className="px-5 py-3">
                      <PatientTagBadge
                        tag={appt.patientTag}
                        isWalkIn={Boolean(appt.isWalkIn)}
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-emerald-700">
                      ₹{(appt.feeAmount || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Walk-In Modal */}
      <WalkInModal
        isOpen={showWalkIn}
        onClose={() => setShowWalkIn(false)}
        onSuccess={() => {
          showToast('Walk-in patient added to the live queue.');
          fetchTodayQueue();
        }}
      />
    </div>
  );
}
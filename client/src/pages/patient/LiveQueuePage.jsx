import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Radio, Users, Clock, ArrowLeft, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { STATUS_STYLES } from '../../utils/constants';
import GamesContainer from '../../games/GamesContainer';

export default function LiveQueuePage() {
  const { id: appointmentId } = useParams();
  const { socket, connected } = useSocket();

  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchQueue = useCallback(async () => {
    try {
      const { data } = await api.get(`/appointments/${appointmentId}/queue`);
      setQueue(data.queue);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load live queue.');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // Subscribe to Socket.io room once we know doctorId & date
  useEffect(() => {
    if (!queue?.doctorId || !queue?.date) return;

    socket.emit('join-queue-room', {
      doctorId: queue.doctorId,
      date: queue.date,
      role: 'PATIENT',
    });

    const handleQueueUpdated = () => {
      fetchQueue();
    };

    socket.on('queue-updated', handleQueueUpdated);
    return () => {
      socket.off('queue-updated', handleQueueUpdated);
    };
  }, [socket, queue?.doctorId, queue?.date, fetchQueue]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !queue) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="text-sm font-semibold text-red-600">{error || 'Queue not found.'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-teal-600 hover:underline">
          Back to Home
        </Link>
      </div>
    );
  }

  const badgeClass =
    STATUS_STYLES[queue.status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          to={`/booking-success/${appointmentId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Appointment Details
        </Link>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Radio
              className={`h-3.5 w-3.5 ${connected ? 'animate-pulse text-emerald-500' : 'text-slate-400'}`}
            />
            {connected ? 'Live' : 'Reconnecting...'}
          </span>
          <button
            onClick={fetchQueue}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
            title="Refresh Queue"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Queue Hero Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{queue.doctorName}</h1>
            <p className="text-sm text-slate-500">Live Queue for {queue.date}</p>
          </div>
          <span
            className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeClass}`}
          >
            {queue.status.replaceAll('_', ' ')}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-teal-600 p-5 text-center text-white">
            <p className="text-xs font-medium text-teal-100">Your Token</p>
            <p className="mt-1 text-4xl font-extrabold">#{queue.yourTokenNumber}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
            <p className="text-xs font-medium text-slate-500">Currently Serving</p>
            <p className="mt-1 text-4xl font-extrabold text-slate-900">
              #{queue.currentlyServingToken || 0}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
            <p className="text-xs font-medium text-slate-500">Estimated Wait</p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-3xl font-extrabold text-slate-900">
              <Clock className="h-6 w-6 text-teal-600" />
              {queue.estimatedWaitMins}m
            </p>
            <p className="mt-1 flex items-center justify-center gap-1 text-xs text-slate-500">
              <Users className="h-3.5 w-3.5" />
              {queue.patientsAhead} {queue.patientsAhead === 1 ? 'patient' : 'patients'} ahead
            </p>
          </div>
        </div>
      </div>

      {/* Waiting Room Mini-Games */}
      <GamesContainer />
    </div>
  );
}
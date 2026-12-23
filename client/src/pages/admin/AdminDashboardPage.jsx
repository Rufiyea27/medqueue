import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Stethoscope,
  CalendarCheck,
  IndianRupee,
  RefreshCw,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import api from '../../services/api';

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [revenueByDoctor, setRevenueByDoctor] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;

      const { data } = await api.get('/admin/analytics', { params });
      setMetrics(data.metrics || {});
      setRevenueByDoctor(data.revenueByDoctor || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const statCards = [
    {
      label: 'Total Revenue',
      value: `₹${(metrics?.totalRevenue || 0).toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Doctors',
      value: metrics?.totalDoctors ?? 0,
      icon: Stethoscope,
      color: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Total Patients',
      value: metrics?.totalPatients ?? 0,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Completed / Total Appts',
      value: `${metrics?.completedAppointments ?? 0} / ${metrics?.totalAppointments ?? 0}`,
      icon: CalendarCheck,
      color: 'bg-purple-50 text-purple-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Super Admin Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">
            Global performance across all clinics, doctors, and appointments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            title="From Date"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            title="To Date"
          />
          {(from || to) && (
            <button
              onClick={() => {
                setFrom('');
                setTo('');
              }}
              className="text-xs font-semibold text-teal-600 hover:underline"
            >
              Clear
            </button>
          )}
          <button
            onClick={fetchAnalytics}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900">
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue by Doctor Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Performance by Doctor</h2>
          <Link
            to="/admin/doctors"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
          >
            Manage Doctors
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Doctor</th>
                <th className="px-5 py-3">Speciality</th>
                <th className="px-5 py-3 text-right">Appointments</th>
                <th className="px-5 py-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                    Loading analytics...
                  </td>
                </tr>
              ) : revenueByDoctor.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    No doctor data yet. Add your first doctor in Manage Doctors.
                  </td>
                </tr>
              ) : (
                revenueByDoctor.map((row) => (
                  <tr key={row.doctorId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {row.doctorName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{row.speciality}</td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-700">
                      {row.appointments}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-700">
                      ₹{(row.revenue || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
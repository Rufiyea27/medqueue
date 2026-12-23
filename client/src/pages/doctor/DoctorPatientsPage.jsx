import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Users,
  ArrowRight,
  AlertCircle,
  Phone,
  Calendar,
} from 'lucide-react';
import api from '../../services/api';

export default function DoctorPatientsPage() {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPatients = useCallback(async (query) => {
    setLoading(true);
    setError('');
    try {
      const params = query.trim() ? { search: query.trim() } : {};
      const { data } = await api.get('/doctor/patients', { params });
      setPatients(data.patients || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load patients.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPatients(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchPatients]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Patients</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse patients who have consulted with you and inspect their visit history.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or phone..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : patients.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            No patients found.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {search
              ? 'Try searching with a different name or phone number.'
              : 'Patients will appear here once they book an appointment with you.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {patients.map((patient) => (
            <Link
              key={patient._id}
              to={`/doctor/patients/${patient._id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-400 hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-teal-700">
                      {patient.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {patient.age ? `${patient.age} yrs` : '—'} •{' '}
                      {patient.sex || '—'}
                    </p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700">
                    {patient.totalVisits ?? 0}{' '}
                    {patient.totalVisits === 1 ? 'visit' : 'visits'}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  {patient.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {patient.phone}
                    </p>
                  )}
                  {patient.lastVisitDate && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Last visit: {patient.lastVisitDate}
                    </p>
                  )}
                </div>
              </div>

              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-600">
                View History <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
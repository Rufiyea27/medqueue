import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Calendar,
  FileText,
  IndianRupee,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import api from '../../services/api';

export default function PatientDetailPage() {
  const { id: patientId } = useParams();

  const [patient, setPatient] = useState(null);
  const [visitHistory, setVisitHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/doctor/patients/${patientId}`)
      .then(({ data }) => {
        setPatient(data.patient || null);
        setVisitHistory(data.visitHistory || []);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message || 'Could not load patient record.'
        );
      })
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/doctor/patients"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Patients
      </Link>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {patient && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white">
              <User className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-slate-900">
                {patient.name}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Age: <span className="font-semibold text-slate-800">{patient.age ?? '—'}</span>{' '}
                • Sex: <span className="font-semibold text-slate-800">{patient.sex ?? '—'}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                {patient.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {patient.phone}
                  </span>
                )}
                {patient.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {patient.address}
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-xl bg-teal-50 px-4 py-2.5 text-center">
              <p className="text-[11px] font-bold tracking-wide text-teal-700 uppercase">
                Visits
              </p>
              <p className="text-2xl font-extrabold text-teal-800">
                {visitHistory.length}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Visit History Timeline */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-teal-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Past Notes & Prescriptions
          </h2>
        </div>

        {visitHistory.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No completed consultation notes recorded yet for this patient.
          </div>
        ) : (
          <div className="space-y-4">
            {visitHistory.map((visit) => (
              <div
                key={visit.appointmentId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Calendar className="h-4 w-4 text-teal-600" />
                    {visit.date}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    <IndianRupee className="h-3 w-3" />
                    {(visit.feeAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="mt-3 space-y-3 text-sm">
                  {visit.remarks && (
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        Reason for Visit
                      </p>
                      <p className="mt-0.5 text-slate-700">{visit.remarks}</p>
                    </div>
                  )}

                  {visit.doctorNotes && (
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        Doctor Notes
                      </p>
                      <p className="mt-0.5 whitespace-pre-line text-slate-800">
                        {visit.doctorNotes}
                      </p>
                    </div>
                  )}

                  {visit.prescriptionText && (
                    <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3.5">
                      <p className="text-xs font-bold text-teal-700 uppercase">
                        Prescription (Rx)
                      </p>
                      <p className="mt-1 whitespace-pre-line text-slate-800">
                        {visit.prescriptionText}
                      </p>
                    </div>
                  )}

                  {visit.prescriptionUrl && (
                    <a
                      href={visit.prescriptionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:underline"
                    >
                      Open Attached Prescription
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
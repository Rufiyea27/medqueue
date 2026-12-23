import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Video,
  Building2,
  Star,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  X,
  ArrowRight,
  FileText,
  IndianRupee,
  ExternalLink,
  Stethoscope,
} from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';

const TABS = [
  { key: 'active', label: 'Upcoming & Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
];

const ACTIVE_STATUSES = [
  'BOOKED',
  'PRESENT_IN_CLINIC',
  'IN_CONSULTATION',
  'AWAITING_PAYMENT',
];

const getDoctorInfo = (appt) => {
  if (typeof appt.doctorId === 'object' && appt.doctorId !== null) {
    return {
      _id: appt.doctorId._id,
      name: appt.doctorId.name || appt.doctorName || 'Assigned Doctor',
      speciality: appt.doctorId.speciality || appt.speciality || '',
      clinicName: appt.doctorId.clinicName || appt.clinicName || '',
    };
  }
  return {
    _id: appt.doctorId,
    name: appt.doctorName || 'Assigned Doctor',
    speciality: appt.speciality || '',
    clinicName: appt.clinicName || '',
  };
};

export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [submittedReviews, setSubmittedReviews] = useState({});

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 4000);
  }, []);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Update this path if your backend route uses e.g. '/appointments/my'
      const { data } = await api.get('/appointments');
      const list = Array.isArray(data.appointments) ? data.appointments : [];
      const sorted = [...list].sort((a, b) => {
        const dateCmp = (b.date || '').localeCompare(a.date || '');
        if (dateCmp !== 0) return dateCmp;
        return (b.startTime || '').localeCompare(a.startTime || '');
      });
      setAppointments(sorted);
    } catch (err) {
      if (err.response?.status === 404) {
        setError(
          'GET /api/appointments is not mounted yet. Check server/routes/appointmentRoutes.js or ask Kalpesh to add the patient list endpoint.'
        );
      } else {
        setError(
          err.response?.data?.message || 'Failed to load your appointments.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const filteredAppointments = useMemo(() => {
    if (activeTab === 'all') return appointments;
    if (activeTab === 'active') {
      return appointments.filter((a) => ACTIVE_STATUSES.includes(a.status));
    }
    if (activeTab === 'completed') {
      return appointments.filter((a) => a.status === 'COMPLETED');
    }
    return appointments.filter((a) => a.status === 'CANCELLED');
  }, [appointments, activeTab]);

  const handleCancel = async (appt) => {
    const doc = getDoctorInfo(appt);
    const confirmed = window.confirm(
      `Cancel your appointment with ${doc.name} on ${appt.date} at ${appt.startTime}? Your slot will be released.`
    );
    if (!confirmed) return;

    setCancellingId(appt._id);
    setError('');
    try {
      await api.patch(`/appointments/${appt._id}/cancel`, {
        reason: 'Cancelled by patient from My Appointments',
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === appt._id ? { ...a, status: 'CANCELLED' } : a
        )
      );
      showToast('Appointment cancelled and slot released.');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to cancel appointment.'
      );
    } finally {
      setCancellingId(null);
    }
  };

  const openReviewModal = (appt) => {
    setReviewTarget(appt);
    setRating(5);
    setHoverRating(0);
    setComment('');
    setReviewError('');
  };

  const closeReviewModal = () => {
    if (reviewSubmitting) return;
    setReviewTarget(null);
    setReviewError('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;

    setReviewSubmitting(true);
    setReviewError('');
    try {
      const { data } = await api.post(
        `/appointments/${reviewTarget._id}/review`,
        {
          rating,
          comment: comment.trim(),
        }
      );

      setSubmittedReviews((prev) => ({
        ...prev,
        [reviewTarget._id]: {
          rating: data.review?.rating ?? rating,
          comment: data.review?.comment ?? comment.trim(),
        },
      }));
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === reviewTarget._id
            ? { ...a, hasReview: true, isReviewed: true }
            : a
        )
      );
      setReviewTarget(null);
      showToast('Thank you! Your review has been submitted.');
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setReviewError('You have already reviewed this appointment.');
      } else {
        setReviewError(
          err.response?.data?.message || 'Could not submit review. Please try again.'
        );
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  const getTabCount = (key) => {
    if (key === 'all') return appointments.length;
    if (key === 'active') {
      return appointments.filter((a) => ACTIVE_STATUSES.includes(a.status)).length;
    }
    if (key === 'completed') {
      return appointments.filter((a) => a.status === 'COMPLETED').length;
    }
    return appointments.filter((a) => a.status === 'CANCELLED').length;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            My Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track live clinic queues, manage bookings, and rate completed visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchAppointments}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
          >
            Book New Visit
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tab.key
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                activeTab === tab.key
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {getTabCount(tab.key)}
            </span>
          </button>
        ))}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Stethoscope className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          <p className="text-base font-semibold text-slate-800">
            No {activeTab === 'all' ? '' : activeTab} appointments found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Browse verified doctors to book an in-clinic or video visit.
          </p>
          <Link
            to="/doctors"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Find a Doctor
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAppointments.map((appt) => {
            const doc = getDoctorInfo(appt);
            const isActive = ACTIVE_STATUSES.includes(appt.status);
            const canCancel =
              appt.status === 'BOOKED' || appt.status === 'PRESENT_IN_CLINIC';
            const isCompleted = appt.status === 'COMPLETED';
            const localReview = submittedReviews[appt._id];
            const alreadyReviewed = Boolean(
              localReview || appt.hasReview || appt.isReviewed || appt.review
            );
            const existingRating =
              localReview?.rating ?? appt.review?.rating ?? null;

            return (
              <div
                key={appt._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  {/* Left: Doctor & Appointment Info */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {doc.name}
                      </h2>
                      <StatusBadge status={appt.status} />
                    </div>

                    {(doc.speciality || doc.clinicName) && (
                      <p className="text-xs font-medium text-teal-700">
                        {[doc.speciality, doc.clinicName]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {appt.date}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {appt.startTime}
                        {appt.queueNumber ? ` • Token #${appt.queueNumber}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        {appt.visitType === 'VIDEO' ? (
                          <>
                            <Video className="h-3.5 w-3.5 text-blue-600" />
                            Video Call
                          </>
                        ) : (
                          <>
                            <Building2 className="h-3.5 w-3.5 text-teal-600" />
                            In-Clinic
                          </>
                        )}
                      </span>
                      {appt.feeAmount > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                          <IndianRupee className="h-3.5 w-3.5" />
                          {appt.feeAmount.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    {appt.remarks && (
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">
                          Reason:
                        </span>{' '}
                        {appt.remarks}
                      </p>
                    )}
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {isActive && (
                      <>
                        <Link
                          to={`/queue/${appt._id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Live Queue
                        </Link>
                        <Link
                          to={`/booking-success/${appt._id}`}
                          state={{ appointment: appt, doctor: doc }}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Manage / Reschedule
                        </Link>
                      </>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === appt._id}
                        onClick={() => handleCancel(appt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {cancellingId === appt._id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}

                    {/* Review CTA enabled strictly after COMPLETED */}
                    {isCompleted && !alreadyReviewed && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(appt)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-600"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Write a Review
                      </button>
                    )}

                    {isCompleted && alreadyReviewed && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        Reviewed{existingRating ? ` (${existingRating}/5)` : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Consultation Notes & Prescription (if completed & provided) */}
                {isCompleted &&
                  (appt.doctorNotes ||
                    appt.prescriptionText ||
                    appt.prescriptionUrl) && (
                    <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-slate-700">
                        <FileText className="h-3.5 w-3.5 text-teal-600" />
                        Visit Summary
                      </div>
                      {appt.doctorNotes && (
                        <p className="text-slate-700">
                          <span className="font-semibold">Notes:</span>{' '}
                          {appt.doctorNotes}
                        </p>
                      )}
                      {appt.prescriptionText && (
                        <p className="whitespace-pre-line rounded-lg bg-white px-2.5 py-2 text-slate-800">
                          <span className="font-semibold text-teal-700">
                            Rx:
                          </span>{' '}
                          {appt.prescriptionText}
                        </p>
                      )}
                      {appt.prescriptionUrl && (
                        <a
                          href={appt.prescriptionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-teal-600 hover:underline"
                        >
                          Open Prescription File
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={closeReviewModal}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Rate Your Visit
                </h2>
                <p className="text-xs text-slate-500">
                  {getDoctorInfo(reviewTarget).name} • {reviewTarget.date}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReviewModal}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reviewError && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              {/* Interactive Star Selector */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Overall Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= (hoverRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="rounded-lg p-1 transition hover:scale-110"
                        aria-label={`Rate ${star} out of 5`}
                      >
                        <Star
                          className={`h-8 w-8 ${
                            filled
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-sm font-bold text-slate-700">
                    {rating}/5
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Your Review
                </label>
                <textarea
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how your consultation and wait time went..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeReviewModal}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  <Star className="h-4 w-4" />
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Star,
  Briefcase,
  SlidersHorizontal,
  Navigation,
  Clock,
  ArrowRight,
  X,
} from 'lucide-react';
import api from '../../services/api';
import useGeolocation from '../../hooks/useGeolocation';
import { SPECIALITIES } from '../../utils/constants';

export default function DoctorListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { coords, loading: geoLoading, error: geoError, requestLocation, clearLocation } =
    useGeolocation();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    speciality: searchParams.get('speciality') || '',
    maxDistanceKm: '',
    minExperience: '',
    minRating: '',
    sortBy: 'rating',
  });

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.speciality) params.speciality = filters.speciality;
      if (filters.minExperience) params.minExperience = filters.minExperience;
      if (filters.minRating) params.minRating = filters.minRating;
      if (filters.sortBy) params.sortBy = filters.sortBy;

      if (coords) {
        params.lat = coords.lat;
        params.lng = coords.lng;
        if (filters.maxDistanceKm) params.maxDistanceKm = filters.maxDistanceKm;
      }

      const { data } = await api.get('/doctors', { params });
      setDoctors(data.doctors || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load doctors.');
    } finally {
      setLoading(false);
    }
  }, [filters, coords]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));

    if (name === 'speciality') {
      if (value) {
        setSearchParams({ speciality: value });
      } else {
        setSearchParams({});
      }
    }
  };

  const resetFilters = () => {
    setFilters({
      speciality: '',
      maxDistanceKm: '',
      minExperience: '',
      minRating: '',
      sortBy: 'rating',
    });
    clearLocation();
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Find a Doctor</h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter by speciality, distance, experience, and verified patient ratings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {coords ? (
            <button
              onClick={clearLocation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-100"
            >
              <Navigation className="h-3.5 w-3.5" />
              Location Active
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={requestLocation}
              disabled={geoLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Navigation className="h-3.5 w-3.5 text-teal-600" />
              {geoLoading ? 'Locating...' : 'Use My Location'}
            </button>
          )}
        </div>
      </div>

      {geoError && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          {geoError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-teal-600" />
            Filters
          </span>
          <button
            onClick={resetFilters}
            className="text-xs font-semibold text-teal-600 hover:underline"
          >
            Reset all
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Speciality */}
          <select
            name="speciality"
            value={filters.speciality}
            onChange={handleFilterChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          >
            <option value="">All Specialities</option>
            {SPECIALITIES.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Max Distance */}
          <select
            name="maxDistanceKm"
            value={filters.maxDistanceKm}
            onChange={handleFilterChange}
            disabled={!coords}
            title={!coords ? 'Click "Use My Location" first' : ''}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">{coords ? 'Any Distance' : 'Distance (Enable Location)'}</option>
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
            <option value="25">Within 25 km</option>
          </select>

          {/* Min Experience */}
          <select
            name="minExperience"
            value={filters.minExperience}
            onChange={handleFilterChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          >
            <option value="">Any Experience</option>
            <option value="3">3+ Years</option>
            <option value="5">5+ Years</option>
            <option value="10">10+ Years</option>
          </select>

          {/* Min Rating */}
          <select
            name="minRating"
            value={filters.minRating}
            onChange={handleFilterChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          >
            <option value="">Any Rating</option>
            <option value="4">4.0+ Stars</option>
            <option value="4.5">4.5+ Stars</option>
          </select>

          {/* Sort By */}
          <select
            name="sortBy"
            value={filters.sortBy}
            onChange={handleFilterChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="experience">Sort: Most Experienced</option>
            {coords && <option value="distance">Sort: Nearest First</option>}
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          {error}
        </div>
      ) : doctors.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">No doctors match your filters.</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing a filter or expanding your search radius.
          </p>
          <button
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Show All Doctors
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doc) => (
            <div
              key={doc._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-start gap-4">
                  <img
                    src={
                      doc.photoUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.name)}&background=0d9488&color=fff`
                    }
                    alt={doc.name}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-bold text-slate-900">{doc.name}</h2>
                    <p className="text-sm font-medium text-teal-600">{doc.speciality}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {doc.averageRating ? doc.averageRating.toFixed(1) : 'New'}
                        {doc.reviewCount > 0 && (
                          <span className="font-normal text-slate-400">({doc.reviewCount})</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        {doc.experienceYears} yrs
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      {doc.clinicName ? `${doc.clinicName} — ` : ''}
                      {doc.address}
                      {typeof doc.distanceKm === 'number' && (
                        <span className="ml-1.5 font-semibold text-teal-700">
                          ({doc.distanceKm.toFixed(1)} km)
                        </span>
                      )}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{doc.consultationDurationMins || 15} min slots</span>
                  </p>
                </div>
              </div>

              <Link
                to={`/doctors/${doc._id}`}
                state={{ doctor: doc }}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Book Appointment
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
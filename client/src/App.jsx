import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import HomePage from './pages/public/HomePage';
import DoctorListingPage from './pages/public/DoctorListingPage';
import DoctorBookingPage from './pages/public/DoctorBookingPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import PatientAppointmentsPage from './pages/patient/PatientAppointmentsPage';
import PostBookingPage from './pages/patient/PostBookingPage';
import LiveQueuePage from './pages/patient/LiveQueuePage';
import ReceptionistDashboardPage from './pages/receptionist/ReceptionistDashboardPage';
import DoctorDashboardPage from './pages/doctor/DoctorDashboardPage';
import ActiveConsultationPage from './pages/doctor/ActiveConsultationPage';
import DoctorAppointmentsPage from './pages/doctor/DoctorAppointmentsPage';
import DoctorPatientsPage from './pages/doctor/DoctorPatientsPage';
import PatientDetailPage from './pages/doctor/PatientDetailPage';
import DoctorReceptionistsPage from './pages/doctor/DoctorReceptionistsPage';
import DoctorProfilePage from './pages/doctor/DoctorProfilePage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ManageDoctorsPage from './pages/admin/ManageDoctorsPage';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes with Navbar & Footer */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/doctors" element={<DoctorListingPage />} />
              <Route path="/doctors/:id" element={<DoctorBookingPage />} />

              {/* Patient Protected Routes */}
              <Route element={<ProtectedRoute allowedRoles={['PATIENT']} />}>
                <Route
                  path="/appointments"
                  element={<PatientAppointmentsPage />}
                />
                <Route
                  path="/booking-success/:id"
                  element={<PostBookingPage />}
                />
                <Route path="/queue/:id" element={<LiveQueuePage />} />
              </Route>
            </Route>

            {/* Standalone Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Receptionist Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['RECEPTIONIST']} />}>
              <Route element={<DashboardLayout />}>
                <Route
                  path="/receptionist/dashboard"
                  element={<ReceptionistDashboardPage />}
                />
              </Route>
            </Route>

            {/* Doctor Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
              <Route element={<DashboardLayout />}>
                <Route
                  path="/doctor/dashboard"
                  element={<DoctorDashboardPage />}
                />
                <Route
                  path="/doctor/consultation/:id"
                  element={<ActiveConsultationPage />}
                />
                <Route
                  path="/doctor/appointments"
                  element={<DoctorAppointmentsPage />}
                />
                <Route
                  path="/doctor/patients"
                  element={<DoctorPatientsPage />}
                />
                <Route
                  path="/doctor/patients/:id"
                  element={<PatientDetailPage />}
                />
                <Route
                  path="/doctor/receptionists"
                  element={<DoctorReceptionistsPage />}
                />
                <Route
                  path="/doctor/profile"
                  element={<DoctorProfilePage />}
                />
              </Route>
            </Route>

            {/* Super Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
              <Route element={<DashboardLayout />}>
                <Route
                  path="/admin/dashboard"
                  element={<AdminDashboardPage />}
                />
                <Route
                  path="/admin/doctors"
                  element={<ManageDoctorsPage />}
                />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
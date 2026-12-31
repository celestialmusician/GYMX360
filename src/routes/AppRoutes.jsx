import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import MainLayout from '@/layouts/MainLayout.jsx';
import Home from '@/pages/Home.jsx';
import { PageLoader } from '@/components/common/PageLoader.jsx';
import { HOME, useAuth } from '@/context/AuthContext.jsx';

// Every screen below is its own small file, downloaded only when it is opened.
const About = lazy(() => import('@/pages/About.jsx'));
const Contact = lazy(() => import('@/pages/Contact.jsx'));
const Login = lazy(() => import('@/pages/Login.jsx'));
const SetMpin = lazy(() => import('@/pages/SetMpin.jsx'));
const NotFound = lazy(() => import('@/pages/NotFound.jsx'));
const AuthLayout = lazy(() => import('@/layouts/AuthLayout.jsx'));
const AppLayout = lazy(() => import('@/layouts/AppLayout.jsx'));

const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard.jsx'));
const Members = lazy(() => import('@/pages/admin/Members.jsx'));
const MemberNew = lazy(() => import('@/pages/admin/MemberNew.jsx'));
const Trainers = lazy(() => import('@/pages/admin/Trainers.jsx'));
const TrainerNew = lazy(() => import('@/pages/admin/TrainerNew.jsx'));
const Plans = lazy(() => import('@/pages/admin/Plans.jsx'));
const Attendance = lazy(() => import('@/pages/admin/Attendance.jsx'));
const Reports = lazy(() => import('@/pages/admin/Reports.jsx'));
const Payments = lazy(() => import('@/pages/admin/Payments.jsx'));
const Announcements = lazy(() => import('@/pages/admin/Announcements.jsx'));
const FeedbackInbox = lazy(() => import('@/pages/admin/FeedbackInbox.jsx'));
const Settings = lazy(() => import('@/pages/admin/Settings.jsx'));

const TrainerDashboard = lazy(() => import('@/pages/trainer/Dashboard.jsx'));
const MemberDashboard = lazy(() => import('@/pages/member/Dashboard.jsx'));
const Progress = lazy(() => import('@/pages/member/Progress.jsx'));
const Membership = lazy(() => import('@/pages/member/Membership.jsx'));

const MyAttendance = lazy(() => import('@/pages/shared/MyAttendance.jsx'));
const MyProfile = lazy(() => import('@/pages/shared/MyProfile.jsx'));
const MyReports = lazy(() => import('@/pages/shared/MyReports.jsx'));
const MyFeedback = lazy(() => import('@/pages/shared/MyFeedback.jsx'));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

/** Sends visitors to sign in, and signed-in people to the area that is theirs. */
function Guard({ role }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (user.role !== role) return <Navigate to={HOME[user.role]} replace />;
  return <Outlet />;
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<SetMpin key="new" mode="register" />} />
            <Route path="forgot-mpin" element={<SetMpin key="forgot" mode="forgot" />} />
          </Route>

          <Route element={<Guard role="admin" />}>
            <Route path="admin" element={<AppLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="members" element={<Members />} />
              <Route path="members/new" element={<MemberNew />} />
              <Route path="trainers" element={<Trainers />} />
              <Route path="trainers/new" element={<TrainerNew />} />
              <Route path="plans" element={<Plans />} />
              <Route path="attendance" element={<Attendance />} />
              <Route path="reports" element={<Reports />} />
              <Route path="payments" element={<Payments />} />
              <Route path="announcements" element={<Announcements />} />
              <Route path="feedback" element={<FeedbackInbox />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>

          <Route element={<Guard role="trainer" />}>
            <Route path="trainer" element={<AppLayout />}>
              <Route index element={<TrainerDashboard />} />
              <Route path="attendance" element={<MyAttendance />} />
              <Route path="reports" element={<MyReports />} />
              <Route path="feedback" element={<MyFeedback />} />
              <Route path="profile" element={<MyProfile />} />
            </Route>
          </Route>

          <Route element={<Guard role="member" />}>
            <Route path="member" element={<AppLayout />}>
              <Route index element={<MemberDashboard />} />
              <Route path="attendance" element={<MyAttendance />} />
              <Route path="progress" element={<Progress />} />
              <Route path="membership" element={<Membership />} />
              <Route path="reports" element={<MyReports />} />
              <Route path="feedback" element={<MyFeedback />} />
              <Route path="profile" element={<MyProfile />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}

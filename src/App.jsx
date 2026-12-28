import { Routes, Route } from "react-router-dom";
import LanguageSelector from "./i18n/LanguageSelector.jsx";

import Home from "./pages/Home";
import Neurology from "./pages/Neurology.jsx";
import Register from "./pages/Register";
import BusinessAffiliateRegistration from "./pages/BusinessAffiliateRegistration.jsx";
import BusinessAffiliateLogin from "./pages/BusinessAffiliateLogin.jsx";
import BusinessAffiliateDashboard from "./pages/BusinessAffiliateDashboard.jsx";
import Login from "./pages/Login";
import PasswordRecovery from "./pages/PasswordRecovery.jsx";
import EmailVerification from "./pages/EmailVerification.jsx";
import MainDashboard from "./pages/MainDashboard";
import TherapyExplorer from "./pages/TherapyExplorer.jsx";
import Appointments from "./pages/Appointments.jsx";
import AdminAppointments from "./pages/AdminAppointments.jsx";
import Profile from "./pages/Profile";
import Directory from "./pages/Directory.jsx";
import MembershipPlans from "./pages/MembershipPlans.jsx";
import MembershipCheckout from "./pages/MembershipCheckout.jsx";
import TermsOfUse from "./pages/termsofuse.jsx";
import AccountPrivacy from "./pages/AccountPrivacy.jsx";
import AccountTerms from "./pages/AccountTerms.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminUserProfile from "./pages/AdminUserProfile.jsx";
import AdminMetrics from "./pages/AdminMetrics.jsx";
import Referrals from "./pages/Referrals.jsx";
import AdminReferrals from "./pages/AdminReferrals.jsx";
import AdminBenefits from "./pages/AdminBenefits.jsx";
import AdminMemberships from "./pages/AdminMemberships.jsx";
import AdminFees from "./pages/AdminFees.jsx";
import AdminPayments from "./pages/AdminPayments.jsx";
import AdminEmailTemplates from "./pages/AdminEmailTemplates.jsx";
import AdminFormLinks from "./pages/AdminFormLinks.jsx";
import AdminTherapyPrices from "./pages/AdminTherapyPrices.jsx";
import AdminAppointmentPricing from "./pages/AdminAppointmentPricing.jsx";
import ProtectedRoute from "./components/protectedroute";
import DashboardLayout from "./components/dashboardlayout";


export default function App() {

  return (

    <><LanguageSelector /><Routes>
      <Route path="/" element={<Home />} />
      <Route path="/Peptides" element={<Neurology key="peptides" peptidesOnly />} />
      <Route path="/neurology" element={<Neurology key="neurology" />} />
      <Route path="/Neuorology" element={<Neurology />} />
      <Route path="/register" element={<Register />} />
      <Route path="/business-affiliate/register" element={<BusinessAffiliateRegistration />} />
      <Route path="/business-affiliate/login" element={<BusinessAffiliateLogin />} />
      <Route path="/business-affiliate/dashboard" element={<BusinessAffiliateDashboard />} />
      <Route path="/login" element={<Login />} />
      <Route path="/provider/login" element={<Login providerLogin />} />
      <Route path="/verify-email" element={<EmailVerification />} />
      <Route path="/forgot-password" element={<PasswordRecovery key="forgot" />} />
      <Route path="/reset-password" element={<PasswordRecovery key="reset" reset />} />
      <Route path="/termsofuse" element={<TermsOfUse />} />
      <Route path="/account-privacy" element={<AccountPrivacy />} />
      <Route path="/account-terms" element={<AccountTerms />} />
      {/* <Route path="test" element={<DashboardLayout />} /> */}

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
            <Route path='dashboard' element={<MainDashboard />}/>
            <Route path="appointments" element={<Appointments />} />
            <Route path="therapies" element={<TherapyExplorer />} />
            <Route path="therapies/:topicId" element={<TherapyExplorer />} />
            <Route path="therapies/:topicId/:medicationId" element={<TherapyExplorer />} />
            <Route path='profile' element={<Profile />} />
            <Route path="directory" element={<Directory />} />
            <Route path="memberships" element={<MembershipPlans />} />
            <Route path="referrals" element={<Referrals />} />
            <Route path="memberships/:planId/payment" element={<MembershipCheckout />} />
            <Route element={<ProtectedRoute requiredRole="provider" />}>
              <Route path="provider" element={<AdminAppointments providerWorkspace />} />
              <Route path="provider/patients/:userId" element={<AdminUserProfile providerView />} />
            </Route>
            <Route element={<ProtectedRoute requiredRole="admin" />}>
              <Route path="admin" element={<AdminDashboard />} />
              <Route path="admin/users/:userId" element={<AdminUserProfile />} />
              <Route path="admin/metrics" element={<AdminMetrics />} />
              <Route path="admin/referrals" element={<AdminReferrals />} />
              <Route path="admin/metrics/:metric" element={<AdminMetrics />} />
              <Route path="admin/appointments" element={<AdminAppointments />} />
              <Route path="admin/benefits" element={<AdminBenefits />} />
              <Route path="admin/memberships" element={<AdminMemberships />} />
              <Route path="admin/fees" element={<AdminFees />} />
              <Route path="admin/payments" element={<AdminPayments />} />
              <Route path="admin/email-templates" element={<AdminEmailTemplates />} />
              <Route path="admin/form-links" element={<AdminFormLinks />} />
              <Route path="admin/therapy-prices" element={<AdminTherapyPrices />} />
              <Route path="admin/appointment-pricing" element={<AdminAppointmentPricing />} />
            </Route>
        </Route>
      </Route>
    </Routes></>
  );
}



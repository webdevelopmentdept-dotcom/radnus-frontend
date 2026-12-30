import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import Gallery from "./components/shared/Gallery";
import './index.css';
import './App.css';
/* Shared */
import RadnusNavbar from "./components/shared/RadnusNavbar";
import TopServiceBar from "./components/shared/TopServiceBar";
import RadnusFooter from "./components/shared/RadnusFooter";

/* Public */
import RadnusHome from "./components/RadnusHome";
import RadnusAbout from "./components/RadnusAbout";
import RadnusAcademy from "./components/Services/RadnusAcademy";
import WhiteLabelPage from "./components/Services/WhiteLabelPage";
import ToolsTech from "./components/Services/ToolstTech";
import Accessories from "./components/Services/Accessories";
import Service from "./components/Services/Services";
import Placement from "./components/Services/Placement";
import Timeline from "./components/Services/Timeline";
import Startup from "./components/Services/Startup";
import Career from "./components/Career";
import CareerDetail from "./components/shared/CareerDetail";
import ThankYou from "./ThankYou";
import jobsData from "./components/jobsData";
import ShadeOfTrust from "./components/Shadeoftrust";
import Mascot from "./components/shared/Mascot";
import InternshipApply from "./pages/InternshipApply";
import PushNotificationManager from "./components/shared/PushNotificationManager";

/* Auth */
import Login from "./pages/auth/Login";
import HrLogin from "./pages/hr/HrLogin";
import AdminLogin from "./pages/admin/AdminLogin";
import PartnerLogin from "./pages/Channel/PartnerLogin";

/* Employee */
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import Employeelogin from "./pages/employee/Employeelogin";
import UploadDocuments from "./pages/employee/UploadDocuments";
import MyPerformance from "./pages/employee/Myperformance";
import SelfAssessment from "./pages/employee/Selfassessment";
// import EmployeeSalaryDashboard from "./pages/employee/EmployeeSalaryDashboard";
import MyPackage from "./pages/employee/Mypackage";
import MyDocuments from "./pages/employee/Mydocuments";
import EmployeeAttendance from "./pages/employee/EmployeeAttendance";
import EmployeeNotifications from "./pages/employee/EmployeeNotifications";
import MyProfile from "./pages/employee/Myprofile";
import FeedbackFill from "./pages/employee/FeedbackFill";
import ImpactBonusEmployee from "./pages/employee/ImpactBonusEmployee";
import WellnessEmployee from "./pages/employee/WellnessEmployee";
import Myclubs from "./pages/employee/Myclubs";
import EmployeeLeadershipTrack from "./pages/employee/EmployeeLeadershipTrack";
import EmployeeRetentionPlan from "./pages/employee/EmployeeRetentionPlan";
import AlumniNetworkEmployee from "./pages/employee/Alumninetworkemployee";
import TrainingRoadmapEmployee from "./pages/employee/Trainingroadmapemployee";
import EmployeeAppraisal from "./pages/employee/EmployeeAppraisal";
import MyIncentive from "./pages/employee/MyIncentive";
import EmployeePolicies from "./pages/employee/EmployeePolicies";
import EmployeeSOPView from "./pages/employee/Employeesopview";
import ForgotPassword from "./pages/employee/Forgotpassword";
import ResetPassword from "./pages/employee/Resetpassword";
import EmployeeAnnouncements from "./pages/employee/Employeeannouncements";
import MyApplications from "./pages/employee/Myapplications";
import MyPayslips from "./pages/employee/MyPayslips";
import RaiseTicket from "./pages/employee/RaiseTicket";
import EmployeeFeedback from "./pages/employee/EmployeeFeedback";
import MyAdvances from "./pages/employee/MyAdvances";
import EmployeeProductManagement from "./pages/employee/EmployeeProductManagement";
import LoanProcess from "./pages/employee/LoanProcess";
import LoanProcessReport from "./pages/employee/LoanProcessReport";
import EmployeeHrInduction from "./pages/employee/Employeehrinduction";
import MyTeamKpi from "./pages/employee/MyTeamKpi";
import LoanFollowup from "./pages/employee/LoanFollowup";
import TeamLeaveRequests from "./pages/employee/TeamLeaveRequests";
import MyLifeVision from "./pages/employee/MyLifeVision";
import TeamSharedGoals from "./pages/employee/Teamsharedgoals";
import Admission from "./pages/employee/Admission";
import AdmissionReport from "./pages/employee/AdmissionReport";
import Sales from "./pages/employee/Sales";
import MyAwards from "./pages/employee/MyAwards";
import EmployeeWorkDay from "./pages/employee/EmployeeWorkDay";
import EmployeeTeamTasks from "./pages/employee/EmployeeTeamTasks";
import EmployeeComplaints from "./pages/employee/EmployeeComplaints";
import ComplaintCommittee from "./pages/employee/ComplaintCommittee";
import ServiceTeamReport from "./pages/employee/ServiceTeamReport";
import SalesReport from "./pages/employee/SalesReport";
import Distributor from "./pages/employee/Distributor";
import DistributorReport from "./pages/employee/DistributorReport";
import MyPip from "./pages/employee/MyPip";
import MyAchievers from "./pages/employee/MyAchievers";

/* HR */
import HrDashboard from "./pages/hr/HrDashboard";
import HrApplicants from "./pages/hr/HrApplicants";
import HrEmployees from "./pages/hr/HrEmployees";
import KpiTemplates from "./pages/hr/KpiTemplates";
import HRAttendancePage from "./pages/hr/Hrattendancepage";
import HRLeaveRequests from "./pages/hr/Hrleaverequests";
import HrSettings from "./pages/hr/HrSettings";
import HrActiveEmployees from "./pages/hr/Hractiveemployees";
import HrNotifications from "./pages/hr/HrNotifications";
import JobPostings from "./pages/hr/JobPosting";
import OkrDashboard from "./pages/hr/Okrdashboard";
import GradeMaster from "./pages/hr/Grademaster";
import AssignGrade from "./pages/hr/AssignGrade";
import GradeReports from "./pages/hr/GradeReport";
import OkrSetup from "./pages/hr/Okrsetup";
import FeedbackCycleSetup from "./pages/hr/Feedbackcyclesetup";
import VariablePayDashboard from "./pages/hr/VariablePayDashboard";
import FeedbackNominations from "./pages/hr/Feedbacknominations";
import FeedbackSubmissions from "./pages/hr/FeedbackSubmissions";
import HrManagerFeedback from "./pages/hr/Hrmanagerfeedback";
import AwardsDashboard from "./pages/hr/AwardsDashboard";
import FeedbackReports from "./pages/hr/Feedbackreports";
import EsopDashboard from "./pages/hr/EsopDashboard";
import ImpactBonusDashboard from "./pages/hr/ImpactBonusDashboard";
import DepartmentMaster from "./pages/hr/Departmentmaster";
import WellnessHr from "./pages/hr/WellnessHr";
import Corporateclubshr from "./pages/hr/Corporateclubshr";
import RetentionPlan from "./pages/hr/RetentionPlan";
import HrDashboardHome from "./pages/hr/HrDashboardHome";
import HrPending from "./pages/hr/HrPending";
import HrApproved from "./pages/hr/HrApproved";
import HrRejected from "./pages/hr/HrRejected";
import AssignKpi from "./pages/hr/AssignKpi";
import PerformanceReviews from "./pages/hr/PerformanceReviews";
import PerformanceReports from "./pages/hr/Performancereports";
import EngagementCalendar from "./pages/hr/EngagementCalender";
import HrLeadershipTrack from "./pages/hr/HrLeadershipTrack";
import AlumniNetwork from "./pages/hr/AlumniNetwork";
import TrainingRoadmapHR from "./pages/hr/Trainingroadmaphr";
import AppraisalHub from "./pages/hr/AppraisalHub";
import IncentiveAssign from "./pages/hr/IncentiveAssign";
import IncentivePlans from "./pages/hr/IncentivePlans";
import IncentiveResults from "./pages/hr/IncentiveResults";
import PolicyManagement from "./pages/hr/PolicyManagement";
import SOPManagement from "./pages/hr/Sopmanagement";
import PolicyQuizManagementPage from "./pages/hr/PolicyQuizManagementPage";
import DeptGradeSalary from "./pages/hr/DeptGradeSalary";
import HRAnnouncements from "./pages/hr/Hrannouncements";
import EsslEmployeeManager from "./pages/hr/EsslEmployeeManager";
import DepartmentScoreboard from "./pages/hr/DepartmentScoreboard";
import PayrollDashboard from "./pages/hr/PayrollDashboard";
import PayslipDetail from "./pages/hr/PayslipDetail";
import HrTickets from "./pages/hr/HrTickets";
import HrFeedback from "./pages/hr/HrFeedback";
import AdvanceRequests from "./pages/hr/AdvanceRequests";
import ProductManagement from "./pages/hr/Productmanagement";
import LoanIncentivePayouts from "./pages/hr/LoanIncentivePayouts";
import HrInternships from "./pages/hr/HrInternships";
import HrInduction from "./pages/hr/HrInduction";
import KpiLeaderAccess from "./pages/hr/KpiLeaderAccess";
import HrSharedGoals from "./pages/hr/Hrsharedgoals";
import AwardConfig from "./pages/hr/AwardConfig";
import AwardEvaluation from "./pages/hr/AwardEvaluation";
import SchemeProgress from "./pages/hr/SchemeProgress";
import RewardsRegister from "./pages/hr/RewardsRegister";
import AwardApprovals from "./pages/hr/AwardApprovals";
import RecognitionSettings from "./pages/hr/RecognitionSettings";
import KpiClassificationSettings from "./pages/hr/KpiClassificationSettings";
import PipManagement from "./pages/hr/PipManagement";
import AchieversManagement from "./pages/hr/AchieversManagement";
import ModuleAlerts from "./pages/hr/ModuleAlerts";
import WorkModeManager from "./pages/hr/WorkModeManager";
import HrWorkTasks from "./pages/hr/HrWorkTasks";
import HrWorkReports from "./pages/hr/HrWorkReports";
import SalaryStatement from "./pages/hr/SalaryStatement";
import AccountSalaryStatement from "./pages/employee/AccountSalaryStatement";
/* Admin */
import AdminLayout from "./pages/layouts/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ApplicantList from "./pages/admin/ApplicantList";
import PartnerList from "./pages/admin/PartnerList";
import LeadList from "./pages/admin/LeadList";
import AdvanceRecords from "./pages/admin/AdvanceRecords";
import SystemSettings from "./pages/admin/SystemSetting";
import AdminUpdates from "./pages/admin/AdminUpdates";
import CourseManagement from "./pages/admin/CourseManagement";
import ShopOwnerList from "./components/admin/Shopownerlist";
import TechnicianList from "./components/admin/Technicianlist";
import AdminLoanProcess from "./components/admin/AdminLoanProcess";
import AdminLoanAccess from "./components/admin/Adminloanaccess";
import AdminPendingApprovals from "./components/admin/AdminPendingApprovals";
import AdminLoanAnalytics from "./components/admin/AdminLoanAnalytics";
import ManageHrAccounts from "./pages/admin/ManageHrAccounts";
import AdminNotifications from "./pages/admin/AdminNotifications";
import HrActivity from "./pages/admin/HrActivity";
import AdminAdmission from "./components/admin/AdminAdmission";
import AdminAdmissionAccess from "./components/admin/AdminAdmissionAccess";
import AdminAdmissionSettings from "./components/admin/AdminAdmissionSettings";
import AdminComplaints from "./pages/admin/AdminComplaints";
import AdminSales from "./components/admin/AdminSales";
import AdminSalesProducts from "./components/admin/AdminSalesProducts";
import AdminSalesAccess from "./components/admin/AdminSalesAccess";
import AdminDistributor from "./components/admin/AdminDistributor";
import AdminDistributorAccess from "./components/admin/AdminDistributorAccess";
/* Channel */
import ChannelDashboard from "./pages/Channel/ChannelDashboard";
import DashboardOverview from "./pages/Channel/DashboardOverview";
import AddLead from "./pages/Channel/AddLead";
import MyLeads from "./pages/Channel/MyLeads";
import Courses from "./pages/Channel/Courses";
import CourseDetail from "./pages/Channel/CourseDetail";
import PartnerProfile from "./pages/Channel/ProfilePartner";

/* Radnus Connect */
import RadnusConnectHome from "./components/radnusconnect/RadnusConnectHome";
import TechnicianForm from "./components/radnusconnect/TechnicianForm";
import ShopOwnerForm from "./components/radnusconnect/ShopOwnerForm";
import JobBoard from "./components/radnusconnect/JobBoard";
import TechnicianBoard from "./components/radnusconnect/TechnicianBoard";
import PosterManager from "./components/admin/PosterManager";
import AdminTelecallerReport from "./components/admin/AdminTelecallerReport";

/* 🔐 EMPLOYEE PROTECTED ROUTE */
const EmployeeProtectedRoute = ({ children }) => {
  const token =
    localStorage.getItem("employeeToken") ||
    sessionStorage.getItem("employeeToken");
  return token ? children : <Navigate to="/employee/login" replace />;
};

/* HR PROTECTED ROUTE */
const HrProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("hrToken");
  return token ? children : <Navigate to="/hr/login" replace />;
};

function App() {
  const location = useLocation();

  const hideHeaderFooter =
    (location.pathname.startsWith("/admin") &&
      location.pathname !== "/admin/login") ||
    (location.pathname.startsWith("/hr") &&
      location.pathname !== "/hr/login") ||
    (location.pathname.startsWith("/employee") &&
      location.pathname !== "/employee/login") ||
    (location.pathname.toLowerCase().startsWith("/channel") &&
      location.pathname.toLowerCase() !== "/channel/login") ||
    location.pathname.startsWith("/radnus-connect/technician") ||
    location.pathname.startsWith("/radnus-connect/shop-owner");
  location.pathname.startsWith("/radnus-connect/jobs") ||
    location.pathname.startsWith("/radnus-connect/find-technician")


  return (
    <>
      <ScrollToTop />
      <PushNotificationManager />
      {!hideHeaderFooter && <RadnusNavbar />}
      {!hideHeaderFooter && <Mascot />}
      <Routes>
        {/* PUBLIC */}
        <Route path="/" element={<RadnusHome />} />
        <Route path="/about" element={<RadnusAbout />} />
        <Route path="/academy" element={<RadnusAcademy />} />
        <Route path="/thank-you" element={<ThankYou />} />
        <Route path="/whitelabel" element={<WhiteLabelPage />} />
        <Route path="/careers" element={<Career jobsData={jobsData} />} />
        <Route path="/careers/:jobTitle" element={<CareerDetail />} />
        <Route path="/internship-apply" element={<InternshipApply />} />
        <Route path="/tools-tech" element={<ToolsTech />} />
        <Route path="/accessories" element={<Accessories />} />
        <Route path="/service" element={<Service />} />
        <Route path="/placement" element={<Placement />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/startup" element={<Startup />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/shade-of-trust" element={<ShadeOfTrust />} />
        {/* AUTH */}
        <Route path="/login" element={<Login />} />
        <Route path="/employee/login" element={<Employeelogin />} />
        <Route path="/hr/login" element={<HrLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/channel/login" element={<PartnerLogin />} />
        <Route
          path="/employee/upload-docs"
          element={
            <EmployeeProtectedRoute>
              <UploadDocuments />
            </EmployeeProtectedRoute>
          }
        />
        {/* ✅ EMPLOYEE DASHBOARD */}
        <Route
          path="/employee/dashboard"
          element={
            <EmployeeProtectedRoute>
              <EmployeeDashboard />
            </EmployeeProtectedRoute>
          }
        />

        <Route path="/employee/performance" element={<EmployeeProtectedRoute><MyPerformance /></EmployeeProtectedRoute>} />
        <Route path="/employee/pip" element={<EmployeeProtectedRoute><MyPip /></EmployeeProtectedRoute>} />
        <Route path="/employee/achievers" element={<EmployeeProtectedRoute><MyAchievers /></EmployeeProtectedRoute>} />
        <Route path="/employee/self-assessment" element={<EmployeeProtectedRoute><SelfAssessment /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-team-kpi" element={<EmployeeProtectedRoute><MyTeamKpi /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-applications" element={<EmployeeProtectedRoute><MyApplications /></EmployeeProtectedRoute>} />
        <Route path="/employee/team-leave" element={<EmployeeProtectedRoute><TeamLeaveRequests /></EmployeeProtectedRoute>} />
        <Route path="/employee/service-team-report" element={<EmployeeProtectedRoute><ServiceTeamReport /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-salary" element={<EmployeeProtectedRoute><MyPackage /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-documents" element={<EmployeeProtectedRoute><MyDocuments /></EmployeeProtectedRoute>} />
        <Route path="/employee/attendance" element={<EmployeeProtectedRoute><EmployeeAttendance /></EmployeeProtectedRoute>} />
        <Route path="/employee/work-day" element={<EmployeeProtectedRoute><EmployeeWorkDay /></EmployeeProtectedRoute>} />
        <Route path="/employee/team-tasks" element={<EmployeeProtectedRoute><EmployeeTeamTasks /></EmployeeProtectedRoute>} />
        <Route path="/employee/notifications" element={<EmployeeProtectedRoute><EmployeeNotifications /></EmployeeProtectedRoute>} />
        <Route path="/employee/profile" element={<EmployeeProtectedRoute><MyProfile /></EmployeeProtectedRoute>} />
        <Route path="/employee/360-feedback" element={<EmployeeProtectedRoute><FeedbackFill /></EmployeeProtectedRoute>} />
        <Route path="/employee/dashboard/impact-bonus" element={<EmployeeProtectedRoute><ImpactBonusEmployee /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-awards" element={<EmployeeProtectedRoute><MyAwards /></EmployeeProtectedRoute>} />
        <Route path="/employee/wellness" element={<EmployeeProtectedRoute><WellnessEmployee /></EmployeeProtectedRoute>} />
        <Route path="/employee/clubs" element={<EmployeeProtectedRoute><Myclubs /></EmployeeProtectedRoute>} />
        <Route path="/employee/leadership-track" element={<EmployeeProtectedRoute><EmployeeLeadershipTrack /></EmployeeProtectedRoute>} />
        <Route path="/employee/life-vision" element={<EmployeeProtectedRoute><MyLifeVision /></EmployeeProtectedRoute>} />
        <Route path="/employee/team-life-goals" element={<EmployeeProtectedRoute><TeamSharedGoals /></EmployeeProtectedRoute>} />
        <Route path="/employee/retention" element={<EmployeeProtectedRoute><EmployeeRetentionPlan /></EmployeeProtectedRoute>} />
        <Route path="/employee/alumni-network" element={<EmployeeProtectedRoute><AlumniNetworkEmployee /></EmployeeProtectedRoute>} />
        <Route path="/employee/training" element={<EmployeeProtectedRoute><TrainingRoadmapEmployee /></EmployeeProtectedRoute>} />
        <Route path="/employee/appraisal" element={<EmployeeProtectedRoute><EmployeeAppraisal /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-incentive" element={<EmployeeProtectedRoute><MyIncentive /></EmployeeProtectedRoute>} />
        <Route path="/employee/policies" element={<EmployeeProtectedRoute><EmployeePolicies /></EmployeeProtectedRoute>} />
        <Route path="/employee/sops" element={<EmployeeProtectedRoute><EmployeeSOPView /></EmployeeProtectedRoute>} />
        <Route path="/employee/hr-induction" element={<EmployeeProtectedRoute><EmployeeHrInduction /></EmployeeProtectedRoute>} />
        <Route path="/employee/forgot-password" element={<ForgotPassword />} />
        <Route path="/employee/reset-password/:token" element={<ResetPassword />} />
        <Route path="/employee/announcements" element={<EmployeeProtectedRoute><EmployeeAnnouncements /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-payslips" element={<EmployeeProtectedRoute><MyPayslips /></EmployeeProtectedRoute>} />
                <Route path="/employee/salary-statement" element={<EmployeeProtectedRoute><AccountSalaryStatement /></EmployeeProtectedRoute>} />
        <Route path="/employee/raise-ticket" element={<EmployeeProtectedRoute><RaiseTicket /></EmployeeProtectedRoute>} />
        <Route path="/employee/complaints" element={<EmployeeProtectedRoute><EmployeeComplaints /></EmployeeProtectedRoute>} />
        <Route path="/employee/complaint-committee" element={<EmployeeProtectedRoute><ComplaintCommittee /></EmployeeProtectedRoute>} />
        <Route path="/employee/feedback" element={<EmployeeProtectedRoute><EmployeeFeedback /></EmployeeProtectedRoute>} />
        <Route path="/employee/my-advance" element={<EmployeeProtectedRoute><MyAdvances /></EmployeeProtectedRoute>} />
        <Route path="/employee/products" element={<EmployeeProtectedRoute> <EmployeeProductManagement />  </EmployeeProtectedRoute>} />
        <Route path="/employee/loan-process" element={<EmployeeProtectedRoute>  <LoanProcess /> </EmployeeProtectedRoute>} />
        <Route path="/employee/loan-process-report" element={<EmployeeProtectedRoute>  <LoanProcessReport /> </EmployeeProtectedRoute>} />
        <Route path="/employee/loan-followup" element={<EmployeeProtectedRoute>  <LoanFollowup /> </EmployeeProtectedRoute>} />
        <Route path="/employee/admission" element={<EmployeeProtectedRoute> <Admission /> </EmployeeProtectedRoute>} />
        <Route path="/employee/admission-report" element={<EmployeeProtectedRoute> <AdmissionReport /> </EmployeeProtectedRoute>} />
        <Route path="/employee/sales" element={<EmployeeProtectedRoute> <Sales /> </EmployeeProtectedRoute>} />
        <Route path="/employee/sales-report" element={<EmployeeProtectedRoute> <SalesReport /> </EmployeeProtectedRoute>} />
        <Route path="/employee/distributor" element={<EmployeeProtectedRoute> <Distributor /> </EmployeeProtectedRoute>} />
        <Route path="/employee/distributor-report" element={<EmployeeProtectedRoute> <DistributorReport /> </EmployeeProtectedRoute>} />
        <Route path="/employee/loan-incentive-payouts" element={<EmployeeProtectedRoute>  <LoanIncentivePayouts /> </EmployeeProtectedRoute>} />

        {/* HR Routes */}

        <Route
          path="/hr/dashboard"
          element={
            <HrProtectedRoute>
              <HrDashboard />
            </HrProtectedRoute>
          }
        >

          <Route index element={<HrDashboardHome />} />

          <Route path="applicants" element={<HrApplicants />} />
          <Route path="job-postings" element={<JobPostings />} />
          <Route path="hr-induction" element={<HrInduction />} />
          <Route path="employees" element={<HrEmployees />} />
          <Route path="internships" element={<HrInternships />} />

          <Route path="hr-pending" element={<HrPending />} />
          <Route path="hr-approved" element={<HrApproved />} />
          <Route path="hr-reject" element={<HrRejected />} />

          <Route path="active-employees" element={<HrActiveEmployees />} />
          <Route path="work-mode" element={<WorkModeManager />} />
          <Route path="work-tasks" element={<HrWorkTasks />} />
          <Route path="work-reports" element={<HrWorkReports />} />
          <Route path="attendance/daily" element={<HRAttendancePage />} />
          <Route path="attendance/monthly" element={<HRAttendancePage />} />

          <Route path="leave/requests" element={<HRLeaveRequests />} />

          <Route path="masters/departments" element={<DepartmentMaster />} />

          <Route path="/hr/dashboard/wellness" element={<WellnessHr />} />
          <Route path="/hr/dashboard/clubs" element={<Corporateclubshr />} />

          <Route path="retention-plan" element={<RetentionPlan role="hr" />} />

          <Route path="masters/sop" element={<SOPManagement />} />
          <Route path="policies/quiz" element={<PolicyQuizManagementPage />} />

          <Route path="feedback/setup" element={<FeedbackCycleSetup />} />
          <Route path="feedback/nominations" element={<FeedbackNominations />} />
          <Route path="feedback/submissions" element={<FeedbackSubmissions />} />
          <Route path="feedback/manager-feedback" element={<HrManagerFeedback />} />
          <Route path="/hr/dashboard/feedback/reports" element={<FeedbackReports />} />

          <Route path="performance/kpi-templates" element={<KpiTemplates />} />
          <Route path="performance/assign-kpi" element={<AssignKpi />} />
          <Route path="performance/reviews" element={<PerformanceReviews />} />
          <Route path="performance/reports" element={<PerformanceReports />} />
          <Route path="performance/leader-access" element={<KpiLeaderAccess />} />
          <Route path="team-leaders" element={<KpiLeaderAccess />} />
          <Route path="life-growth-shared" element={<HrSharedGoals />} />

          <Route path="performance/okr-dashboard" element={<OkrDashboard />} />
          <Route path="performance/okr-setup" element={<OkrSetup />} />
          <Route path="performance/variable-pay" element={<VariablePayDashboard />} />
          <Route path="performance/esop" element={<EsopDashboard />} />
          <Route path="performance/department-scoreboard" element={<DepartmentScoreboard />} />
          <Route path="performance/classification" element={<KpiClassificationSettings />} />
          <Route path="performance/pip" element={<PipManagement />} />
          <Route path="performance/achievers" element={<AchieversManagement />} />
          <Route path="performance/module-alerts" element={<ModuleAlerts />} />
          <Route path="incentives/plans" element={<IncentivePlans />} />
          <Route path="incentives/assign" element={<IncentiveAssign />} />
          <Route path="incentives/results" element={<IncentiveResults />} />
          <Route path="incentives/loan-payouts" element={<LoanIncentivePayouts />} />

          <Route path="/hr/dashboard/appraisal" element={<AppraisalHub />} />

          <Route path="grading/grade-master" element={<GradeMaster />} />
          <Route path="grading/dept-salary" element={<DeptGradeSalary />} />
          <Route path="grading/assign-grade" element={<AssignGrade />} />
          <Route path="grading/grade-reports" element={<GradeReports />} />

          <Route path="settings" element={<HrSettings />} />
          <Route path="notifications" element={<HrNotifications />} />

          <Route path="recognition/awards" element={<AwardsDashboard />} />
          <Route path="recognition/award-config" element={<AwardConfig />} />
          <Route path="recognition/award-config/:id/evaluate" element={<AwardEvaluation />} />
          <Route path="recognition/award-config/:id/progress" element={<SchemeProgress />} />
          <Route path="recognition/rewards-register" element={<RewardsRegister />} />
          <Route path="recognition/award-approvals" element={<AwardApprovals />} />
          <Route path="recognition/settings" element={<RecognitionSettings />} />
          <Route path="recognition/impact-bonus" element={<ImpactBonusDashboard />} />
          <Route path="recognition/engagement-calendar" element={<EngagementCalendar />} />

          <Route path="leadership-track" element={<HrLeadershipTrack />} />
          <Route path="alumni-network" element={<AlumniNetwork />} />

          <Route path="/hr/dashboard/training" element={<TrainingRoadmapHR />} />
          <Route path="masters/products" element={<ProductManagement />} />


          {/* <Route path="performance/kpi-templates" element={<KpiTemplates />} />
          <Route path="performance/assign-kpi" element={<AssignKpi />} />
          <Route path="performance/reviews" element={<PerformanceReviews />} />
          <Route path="performance/reports" element={<PerformanceReports />} /> */}

          <Route path="policies" element={<PolicyManagement />} />
          <Route path="announcements" element={<HRAnnouncements />} />
          <Route path="essl-manager" element={<EsslEmployeeManager />} />

          <Route path="payroll" element={<PayrollDashboard />} />
          <Route path="salary-statement" element={<SalaryStatement />} />
          <Route path="payroll/payslip/:id" element={<PayslipDetail />} />
          <Route path="payroll/advances" element={<AdvanceRequests />} />

          <Route path="tickets" element={<HrTickets />} />

          <Route path="feedback" element={<HrFeedback />} />
        </Route>


        {/* ADMIN */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="loan-process" element={<AdminLoanProcess />} />
          <Route path="loan-process/access" element={<AdminLoanAccess />} />

          <Route path="loan-analytics" element={<AdminLoanAnalytics />} />
          <Route path="admission" element={<AdminAdmission />} />
          <Route path="admission/access" element={<AdminAdmissionAccess />} />
          <Route path="admission/settings" element={<AdminAdmissionSettings />} />
          <Route path="sales" element={<AdminSales />} />
          <Route path="sales/access" element={<AdminSalesAccess />} />
          <Route path="sales/products" element={<AdminSalesProducts />} />
          <Route path="distributor" element={<AdminDistributor />} />
          <Route path="distributor/access" element={<AdminDistributorAccess />} />
          <Route path="applicants" element={<ApplicantList />} />
          <Route path="partners" element={<PartnerList />} />
          <Route path="leads" element={<LeadList />} />
          <Route path="advance-records" element={<AdvanceRecords />} />
          <Route path="courses" element={<CourseManagement />} />
          <Route path="settings" element={<SystemSettings />} />
          <Route path="radnus-connect/posters" element={<PosterManager />} />
          <Route path="updates" element={<AdminUpdates />} />
          <Route path="hr-accounts" element={<ManageHrAccounts />} />
          <Route path="hr-activity" element={<HrActivity />} />
          <Route path="complaints" element={<AdminComplaints />} />
          <Route path="telecaller-report" element={<AdminTelecallerReport />} />
          <Route path="pending-approvals" element={<AdminPendingApprovals />} />
          <Route path="award-approvals" element={<AwardApprovals />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="pip" element={<PipManagement />} />
          <Route path="achievers" element={<AchieversManagement />} />
          <Route
            path="radnus-connect/shop-owners"
            element={<ShopOwnerList />}
          />
          <Route
            path="radnus-connect/technicians"
            element={<TechnicianList />}
          />
        </Route>

        {/* CHANNEL */}
        <Route path="/channel" element={<ChannelDashboard />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardOverview />} />
          <Route path="add-lead" element={<AddLead />} />
          <Route path="leads" element={<MyLeads />} />
          <Route path="courses" element={<Courses />} />
          <Route path="course/:id" element={<CourseDetail />} />
          <Route path="profile" element={<PartnerProfile />} />
        </Route>

        {/* RADNUS CONNECT */}
        <Route path="/radnus-connect" element={<RadnusConnectHome />} />
        <Route path="/radnus-connect/technician" element={<TechnicianForm />} />
        <Route path="/radnus-connect/shop-owner" element={<ShopOwnerForm />} />
        <Route path="/radnus-connect/jobs" element={<JobBoard />} />
        <Route path="/radnus-connect/find-technician" element={<TechnicianBoard />} />
      </Routes>

      {!hideHeaderFooter && <RadnusFooter />}
    </>
  );
}

export default App;

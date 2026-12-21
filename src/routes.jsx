import { Navigate, useLocation } from 'react-router-dom';
import App from './App';
import Home from './pages/Home';
import HallOfFamePage from './pages/HallOfFamePage';
import NominatePage from './pages/NominatePage';
import VotePage from './pages/VotePage';
import HowToVotePage from './pages/HowToVotePage';
import FaqPage from './pages/FaqPage';
import { TermsPage, PrivacyPage } from './pages/LegalPages';
import VotingLevelsPage from './pages/VotingLevelsPage';
import ContactPage from './pages/ContactPage';
import CategoriesPage from './pages/CategoriesPage';
import ContestantsPage from './pages/ContestantsPage';
import ContestantDetailPage from './pages/ContestantDetailPage';
import FanEntryPage from './pages/FanEntryPage';
import FanChallengePage from './pages/FanChallengePage';
import SponsorsPage from './pages/SponsorsPage';
import EventsPage from './pages/EventsPage';
import ApplicationPage from './pages/ApplicationPage';
import AboutPage from './pages/AboutPage';
import CommunityNominationsPage from './pages/CommunityNominationsPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ReceiptPage from './pages/ReceiptPage';
import PasswordPage from './pages/PasswordPage';
import RequireRole from './auth/RequireRole';

// Fan Dashboard
import FanLayout from './pages/fan/FanLayout';
import FanProfilePage from './pages/fan/FanProfilePage';
import FanContestantsPage from './pages/fan/FanContestantsPage';
import FanMessagesPage from './pages/fan/FanMessagesPage';
import FanVoteHistoryPage from './pages/fan/FanVoteHistoryPage';
import FanPurchasedVotesPage from './pages/fan/FanPurchasedVotesPage';
import FanFavoritesPage from './pages/fan/FanFavoritesPage';
import FanNotificationsPage from './pages/fan/FanNotificationsPage';
import FanEventTicketsPage from './pages/fan/FanEventTicketsPage';
import FanVoteCheckoutPage from './pages/fan/FanVoteCheckoutPage';
import FanNominationsPage from './pages/fan/FanNominationsPage';

// Admin Dashboard
import AdminLayout from './pages/admin/AdminLayout';
import AdminContestantsPage from './pages/admin/AdminContestantsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminVotesPage from './pages/admin/AdminVotesPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminEventsPage from './pages/admin/AdminEventsPage';
import AdminSponsorsPage from './pages/admin/AdminSponsorsPage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminNominationsPage from './pages/admin/AdminNominationsPage';
import AdminHallOfFamePage from './pages/admin/AdminHallOfFamePage';
import AdminFanChallengePage from './pages/admin/AdminFanChallengePage';
import AdminResponsesPage from './pages/admin/AdminResponsesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminInboxPage from './pages/admin/AdminInboxPage';
import AdminSecurityPage from './pages/admin/AdminSecurityPage';

// Contestant Dashboard
import ContestantLayout from './pages/contestant/ContestantLayout';
import ContestantPublicProfilePage from './pages/contestant/ContestantPublicProfilePage';
import ContestantMediaGalleryPage from './pages/contestant/ContestantMediaGalleryPage';
import ContestantVotingPagePage from './pages/contestant/ContestantVotingPagePage';
import ContestantVoteOverviewPage from './pages/contestant/ContestantVoteOverviewPage';
import ContestantVoteGrowthPage from './pages/contestant/ContestantVoteGrowthPage';
import ContestantRankingPage from './pages/contestant/ContestantRankingPage';
import ContestantPerformancePage from './pages/contestant/ContestantPerformancePage';
import ContestantPostsPage from './pages/contestant/ContestantPostsPage';
import ContestantPromotionalMaterialsPage from './pages/contestant/ContestantPromotionalMaterialsPage';
import ContestantSharePromotePage from './pages/contestant/ContestantSharePromotePage';
import ContestantSupportersPage from './pages/contestant/ContestantSupportersPage';
import ContestantDemographicsPage from './pages/contestant/ContestantDemographicsPage';
import ContestantEngagementPage from './pages/contestant/ContestantEngagementPage';
import ContestantNotificationsPage from './pages/contestant/ContestantNotificationsPage';
import ContestantMessagesPage from './pages/contestant/ContestantMessagesPage';

// Public pages render inside <App /> (shared Header/Footer/auth modal via <Outlet />).
// Each dashboard below is a separate top-level route tree with its own self-contained shell.
// /login (used in emails) opens the login form on the home page, keeping ?role= and ?next=.
function LoginRedirect() {
  const params = new URLSearchParams(useLocation().search);
  params.set('login', '1');
  return <Navigate to={`/?${params}`} replace />;
}

const routes = [
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home /> },

      // Public Website
      { path: 'contestants', element: <ContestantsPage /> },
      { path: 'contestants/:id', element: <ContestantDetailPage /> },
      { path: 'fan-challenge', element: <FanChallengePage /> },
      { path: 'fan-challenge/:id', element: <FanEntryPage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'hall-of-fame', element: <HallOfFamePage /> },
      { path: 'sponsors', element: <SponsorsPage /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'apply', element: <ApplicationPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'nominate', element: <NominatePage /> },
      { path: 'community-nominations', element: <CommunityNominationsPage /> },
      { path: 'vote', element: <VotePage /> },
      { path: 'how-to-vote', element: <HowToVotePage /> },
      { path: 'faq', element: <FaqPage /> },
      { path: 'terms', element: <TermsPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'receipt/:id', element: <ReceiptPage /> },
      { path: 'login', element: <LoginRedirect /> },
    ],
  },

  // Fan Dashboard
  {
    path: '/dashboard/fan',
    element: (
      <RequireRole roles={['FAN']}>
        <FanLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="profile" replace /> },
      { path: 'profile', element: <FanProfilePage /> },
      { path: 'contestants', element: <FanContestantsPage /> },
      { path: 'messages', element: <FanMessagesPage /> },
      { path: 'vote', element: <FanVoteCheckoutPage /> },
      { path: 'vote-history', element: <FanVoteHistoryPage /> },
      { path: 'purchased-votes', element: <FanPurchasedVotesPage /> },
      { path: 'favorites', element: <FanFavoritesPage /> },
      { path: 'notifications', element: <FanNotificationsPage /> },
      { path: 'event-tickets', element: <FanEventTicketsPage /> },
      { path: 'nominations', element: <FanNominationsPage /> },
      { path: 'password', element: <PasswordPage /> },
      { path: 'levels', element: <VotingLevelsPage /> },
    ],
  },

  // Admin Dashboard
  {
    path: '/dashboard/admin',
    element: (
      <RequireRole roles={['ADMIN', 'MODERATOR']}>
        <AdminLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="contestants" replace /> },
      { path: 'contestants', element: <AdminContestantsPage /> },
      { path: 'categories', element: <AdminCategoriesPage /> },
      { path: 'votes', element: <AdminVotesPage /> },
      { path: 'payments', element: <AdminPaymentsPage /> },
      { path: 'events', element: <AdminEventsPage /> },
      { path: 'sponsors', element: <AdminSponsorsPage /> },
      { path: 'applications', element: <AdminApplicationsPage /> },
      { path: 'analytics', element: <AdminAnalyticsPage /> },
      { path: 'nominations', element: <AdminNominationsPage /> },
      { path: 'hall-of-fame', element: <AdminHallOfFamePage /> },
      { path: 'users', element: <AdminUsersPage /> },
      { path: 'inbox', element: <AdminInboxPage /> },
      { path: 'security', element: <AdminSecurityPage /> },
      { path: 'fan-challenge', element: <AdminFanChallengePage /> },
      { path: 'responses', element: <AdminResponsesPage /> },
      { path: 'password', element: <PasswordPage /> },
    ],
  },

  // Contestant Dashboard
  {
    path: '/dashboard/contestant',
    element: (
      <RequireRole roles={['CONTESTANT']}>
        <ContestantLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="public-profile" replace /> },
      { path: 'public-profile', element: <ContestantPublicProfilePage /> },
      { path: 'media-gallery', element: <ContestantMediaGalleryPage /> },
      { path: 'voting-page', element: <ContestantVotingPagePage /> },
      { path: 'vote-overview', element: <ContestantVoteOverviewPage /> },
      { path: 'vote-growth', element: <ContestantVoteGrowthPage /> },
      { path: 'ranking', element: <ContestantRankingPage /> },
      { path: 'performance', element: <ContestantPerformancePage /> },
      { path: 'posts', element: <ContestantPostsPage /> },
      { path: 'promotional-materials', element: <ContestantPromotionalMaterialsPage /> },
      { path: 'share-promote', element: <ContestantSharePromotePage /> },
      { path: 'supporters', element: <ContestantSupportersPage /> },
      { path: 'demographics', element: <ContestantDemographicsPage /> },
      { path: 'engagement', element: <ContestantEngagementPage /> },
      { path: 'notifications', element: <ContestantNotificationsPage /> },
      { path: 'messages', element: <ContestantMessagesPage /> },
      { path: 'password', element: <PasswordPage /> },
      { path: 'levels', element: <VotingLevelsPage /> },
    ],
  },
];

export default routes;

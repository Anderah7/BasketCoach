import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { DashboardLayout } from './components/DashboardLayout'
import { FriendsLayout } from './components/FriendsLayout'
import { PublicLayout } from './components/PublicLayout'
import { GuestOnly, RequireAuth, RequireRole } from './components/RouteGuards'
import { AuthProvider } from './contexts/AuthContext'
import { AccountPage } from './pages/AccountPage'
import { CoachDashboard } from './pages/CoachDashboard'
import { CoachAIPage } from './pages/CoachAIPage'
import { CoachExercisesPage } from './pages/CoachExercisesPage'
import { CoachTeamsPage } from './pages/CoachTeamsPage'
import { CoachTrainingsPage } from './pages/CoachTrainingsPage'
import { FanDashboard } from './pages/FanDashboard'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { PlayerDashboard } from './pages/PlayerDashboard'
import { PlayerProfilePage } from './pages/PlayerProfilePage'
import { PlayerTeamPage } from './pages/PlayerTeamPage'
import { PlayerTrainingsPage } from './pages/PlayerTrainingsPage'
import { RegisterPage } from './pages/RegisterPage'
import { FriendsPage } from './pages/FriendsPage'
import { FindUsersPage } from './pages/FindUsersPage'
import { FriendRequestsPage } from './pages/FriendRequestsPage'
import { ChatPage } from './pages/ChatPage'
import { MatchesPage } from './pages/MatchesPage'
import { AdminDashboard } from './pages/AdminDashboard'
import { CompetitionsPage } from './pages/CompetitionsPage'
import { StandingsPage } from './pages/StandingsPage'
import { CoachLineupsPage } from './pages/CoachLineupsPage'
import { MatchLineupPage } from './pages/MatchLineupPage'
import { PlayerMatchesPage } from './pages/PlayerMatchesPage'
import { StatisticsPage } from './pages/StatisticsPage'
import { PlayerStatisticsPage } from './pages/PlayerStatisticsPage'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<GuestOnly><HomePage /></GuestOnly>} />
            <Route path="login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          </Route>

          <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
            <Route path="admin/dashboard" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
            <Route path="admin/account" element={<RequireRole role="admin"><AccountPage /></RequireRole>} />
            <Route path="competitions" element={<CompetitionsPage />} />
            <Route path="standings" element={<StandingsPage />} />
            <Route path="matches" element={<MatchesPage />} />
            <Route path="statistics" element={<StatisticsPage />} />
            <Route path="statistics/players/:playerId" element={<PlayerStatisticsPage />} />
            <Route path="player/stats" element={<RequireRole role="player"><PlayerStatisticsPage /></RequireRole>} />
            <Route path="matches/:matchId/teams/:teamId/lineup" element={<MatchLineupPage />} />
            <Route path="chat/:conversationId?" element={<ChatPage />} />
            <Route path="friends" element={<FriendsLayout />}>
              <Route index element={<FriendsPage />} />
              <Route path="search" element={<FindUsersPage />} />
              <Route path="requests" element={<FriendRequestsPage />} />
            </Route>
            <Route path="coach/dashboard" element={<RequireRole role="coach"><CoachDashboard /></RequireRole>} />
            <Route path="coach/teams" element={<RequireRole role="coach"><CoachTeamsPage /></RequireRole>} />
            <Route path="coach/lineups" element={<RequireRole role="coach"><CoachLineupsPage /></RequireRole>} />
            <Route path="coach/exercises" element={<RequireRole role="coach"><CoachExercisesPage /></RequireRole>} />
            <Route path="coach/trainings" element={<RequireRole role="coach"><CoachTrainingsPage /></RequireRole>} />
            <Route path="coach/ai" element={<RequireRole role="coach"><CoachAIPage /></RequireRole>} />
            <Route path="coach/account" element={<RequireRole role="coach"><AccountPage /></RequireRole>} />
            <Route path="player/dashboard" element={<RequireRole role="player"><PlayerDashboard /></RequireRole>} />
            <Route path="player/team" element={<RequireRole role="player"><PlayerTeamPage /></RequireRole>} />
            <Route path="player/matches" element={<RequireRole role="player"><PlayerMatchesPage /></RequireRole>} />
            <Route path="player/trainings" element={<RequireRole role="player"><PlayerTrainingsPage /></RequireRole>} />
            <Route path="player/profile" element={<RequireRole role="player"><PlayerProfilePage /></RequireRole>} />
            <Route path="fan/dashboard" element={<RequireRole role="fan"><FanDashboard /></RequireRole>} />
            <Route path="fan/account" element={<RequireRole role="fan"><AccountPage /></RequireRole>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App

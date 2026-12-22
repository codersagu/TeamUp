import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Crown,
  Sparkles,
  Users,
  XCircle,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { StudentProfile } from '../types';
import { apiRequest } from '../utils/api';
import { formatDisplayDate } from '../utils/helpers';
import { StudentCard } from '../components/StudentCard';

interface MyTeamRow {
  teamId: number;
  teamName: string;
  description: string;
  status: string;
  leaderId: number;
  maxMembers: number;
  myRole: string;
  eventId: number;
  eventTitle: string;
  eventCategory: string;
  eventDate: string;
}

interface OutgoingApp {
  applicationId: number;
  teamId: number;
  teamName: string;
  eventTitle: string;
  applicationType: 'join_request' | 'invitation';
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  roleTitle?: string;
}

interface LeaderInboxItem {
  applicationId: number;
  teamId: number;
  teamName: string;
  applicantId: number;
  applicantName: string;
  applicantUsn: string;
  applicantBranch: string;
  applicantSemester: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  roleTitle?: string;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [myTeams, setMyTeams] = useState<MyTeamRow[]>([]);
  const [outgoing, setOutgoing] = useState<OutgoingApp[]>([]);
  const [leaderInbox, setLeaderInbox] = useState<LeaderInboxItem[]>([]);
  const [recommendations, setRecommendations] = useState<StudentProfile[]>([]);
  const [actionError, setActionError] = useState('');

  const loadDashboard = async () => {
    try {
      const [overview, recs] = await Promise.all([
        apiRequest<{
          myTeams: MyTeamRow[];
          outgoingApplications: OutgoingApp[];
          leaderInbox: LeaderInboxItem[];
        }>('/teams/my/overview'),
        apiRequest<{ recommendations: StudentProfile[] }>('/students/recommendations'),
      ]);
      setMyTeams(overview.myTeams);
      setOutgoing(overview.outgoingApplications);
      setLeaderInbox(overview.leaderInbox);
      setRecommendations(recs.recommendations.slice(0, 3));
    } catch {
      // Ignore if backend unavailable
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleDecision = async (applicationId: number, decision: 'accepted' | 'rejected') => {
    setActionError('');
    try {
      await apiRequest(`/teams/applications/${applicationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update application');
    }
  };

  const pendingInbox = leaderInbox.filter((i) => i.status === 'pending');
  const incomingInvitations = outgoing.filter(
    (a) => a.applicationType === 'invitation' && a.status === 'pending'
  );

  return (
    <div className="teamup-container py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-[#0f4c81]">
            <UserCheck className="h-3.5 w-3.5" />
            {user?.collegeShortName} • {user?.role.replace('_', ' ')}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-600">
            Track your teams, incoming invitations, join requests, and recommended teammates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/profile"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Edit Skills &amp; Profile
          </Link>
          <Link
            to="/teams"
            className="rounded-xl bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Browse Open Teams
          </Link>
        </div>
      </div>

      {actionError && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      {/* Summary Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Active Teams</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{myTeams.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Pending Join Requests (Leader)</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0f4c81]">{pendingInbox.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Team Invitations</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-700">
            {incomingInvitations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Listed Skills</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {user?.skills.length ?? 0}
          </p>
        </div>
      </div>

      {/* Incoming Team Invitations */}
      {incomingInvitations.length > 0 && (
        <section className="mb-8 rounded-2xl border border-teal-200 bg-teal-50/60 p-5">
          <h2 className="text-base font-bold text-slate-900">Team Invitations Waiting for You</h2>
          <div className="mt-3 space-y-3">
            {incomingInvitations.map((inv) => (
              <div
                key={inv.applicationId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-white p-4"
              >
                <div>
                  <Link
                    to={`/teams/${inv.teamId}`}
                    className="font-bold text-[#0f4c81] hover:underline"
                  >
                    {inv.teamName}
                  </Link>
                  <p className="text-xs text-slate-600">
                    {inv.eventTitle} {inv.roleTitle ? `• Role: ${inv.roleTitle}` : ''}
                  </p>
                  {inv.message && <p className="mt-1 text-xs text-slate-700">"{inv.message}"</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision(inv.applicationId, 'accepted')}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(inv.applicationId, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Leader Inbox */}
      {pendingInbox.length > 0 && (
        <section className="mb-8 rounded-2xl border border-sky-200 bg-sky-50/50 p-5">
          <h2 className="text-base font-bold text-slate-900">
            Pending Join Requests for Teams You Lead
          </h2>
          <div className="mt-3 space-y-3">
            {pendingInbox.map((req) => (
              <div
                key={req.applicationId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/students/${req.applicantId}`}
                      className="font-bold text-slate-900 hover:text-[#0f4c81]"
                    >
                      {req.applicantName}
                    </Link>
                    <span className="text-xs text-slate-500">
                      ({req.applicantUsn} • {req.applicantBranch}, Sem {req.applicantSemester})
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#0f4c81]">
                    Team: {req.teamName} {req.roleTitle ? `• Applying for ${req.roleTitle}` : ''}
                  </p>
                  {req.message && <p className="mt-1 text-xs text-slate-600">"{req.message}"</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision(req.applicationId, 'accepted')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(req.applicationId, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* My Teams */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="teamup-flex-between mb-4">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
              <Users className="h-5 w-5 text-[#0f4c81]" />
              My Teams
            </h2>
            <Link to="/teams" className="text-xs font-semibold text-[#0f4c81] hover:underline">
              Explore all
            </Link>
          </div>
          {myTeams.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have not joined a team yet. Browse open vacancies or create a team for an event!
            </p>
          ) : (
            <div className="space-y-3">
              {myTeams.map((t) => (
                <Link
                  key={t.teamId}
                  to={`/teams/${t.teamId}`}
                  className="block rounded-xl border border-slate-200 p-4 transition hover:border-[#0f4c81] hover:bg-sky-50/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{t.teamName}</span>
                    {t.leaderId === user?.userId && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <Crown className="h-3 w-3" /> Leader
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {t.eventTitle} • {formatDisplayDate(t.eventDate)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#0f4c81]">Role: {t.myRole}</p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* My Requests Status */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="teamup-flex-between mb-4">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
              <Clock className="h-5 w-5 text-teal-600" />
              My Applications &amp; Invites
            </h2>
          </div>
          {outgoing.length === 0 ? (
            <p className="text-sm text-slate-500">No join requests or invitations recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {outgoing.map((app) => (
                <Link
                  key={app.applicationId}
                  to={`/teams/${app.teamId}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{app.teamName}</div>
                    <div className="text-xs text-slate-500">
                      {app.eventTitle} • {app.applicationType === 'invitation' ? 'Invited' : 'Requested'}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      app.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700'
                        : app.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {app.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recommended Teammates */}
      {recommendations.length > 0 && (
        <section className="mt-10">
          <div className="teamup-flex-between mb-4">
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Recommended Teammates for You
              </h2>
              <p className="text-xs text-slate-600">
                Explainable matches based on your skills, interests, and availability.
              </p>
            </div>
            <Link
              to="/teammates"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f4c81] hover:underline"
            >
              See all matches <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="teamup-card-grid">
            {recommendations.map((student) => (
              <StudentCard key={student.userId} student={student} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

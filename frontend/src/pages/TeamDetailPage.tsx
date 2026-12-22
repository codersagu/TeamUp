import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  LogOut,
  MessageSquare,
  Plus,
  Send,
  Star,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { MessageItem, TeamRequirement, TeamSummary } from '../types';
import { apiRequest } from '../utils/api';
import { formatDisplayDate, formatRelativeTime } from '../utils/helpers';

interface MemberRow {
  membershipId: number;
  userId: number;
  name: string;
  usn: string;
  memberRole: string;
  branch: string;
  semester: number;
}

interface ApplicationRow {
  applicationId: number;
  userId: number;
  name?: string;
  usn?: string;
  branch?: string;
  semester?: number;
  reqId?: number;
  roleTitle?: string;
  applicationType: 'join_request' | 'invitation';
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export function TeamDetailPage() {
  const { id } = useParams();
  const teamId = Number(id);
  const { user } = useAuth();
  const { socket } = useSocket();

  const [team, setTeam] = useState<TeamSummary | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [requirements, setRequirements] = useState<TeamRequirement[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [permissions, setPermissions] = useState({ isLeader: false, isMember: false });
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [chatText, setChatText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Join Request Modal
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyReqId, setApplyReqId] = useState<number | ''>('');
  const [applyMessage, setApplyMessage] = useState('');

  // Post Vacancy Modal
  const [vacOpen, setVacOpen] = useState(false);
  const [vacRole, setVacRole] = useState('');
  const [vacSkill, setVacSkill] = useState('');
  const [vacSlots, setVacSlots] = useState(1);
  const [vacReplacement, setVacReplacement] = useState(false);

  // Feedback Modal
  const [fbTarget, setFbTarget] = useState<MemberRow | null>(null);
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');

  const loadTeam = async () => {
    try {
      const data = await apiRequest<{
        team: TeamSummary;
        members: MemberRow[];
        requirements: TeamRequirement[];
        applications: ApplicationRow[];
        permissions: { isLeader: boolean; isMember: boolean };
      }>(`/teams/${teamId}`);
      setTeam(data.team);
      setMembers(data.members);
      setRequirements(data.requirements);
      setApplications(data.applications);
      setPermissions(data.permissions);

      if (data.permissions.isMember) {
        const msgData = await apiRequest<{ messages: MessageItem[] }>(
          `/messages/team/${teamId}`
        );
        setMessages(msgData.messages);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load team');
    }
  };

  useEffect(() => {
    loadTeam();
  }, [teamId]);

  useEffect(() => {
    if (!socket || !permissions.isMember) return;
    socket.emit('team:join', teamId);
    const handler = (msg: MessageItem) => {
      if (msg.teamId === teamId) {
        setMessages((prev) =>
          prev.some((m) => m.messageId === msg.messageId) ? prev : [...prev, msg]
        );
      }
    };
    socket.on('team:message', handler);
    return () => {
      socket.emit('team:leave', teamId);
      socket.off('team:message', handler);
    };
  }, [socket, permissions.isMember, teamId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      await apiRequest(`/teams/${teamId}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          reqId: applyReqId || null,
          message: applyMessage,
        }),
      });
      setApplyOpen(false);
      setApplyMessage('');
      setStatusMsg('Join request sent to the team leader!');
      await loadTeam();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send request');
    }
  };

  const handlePostVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await apiRequest(`/teams/${teamId}/requirements`, {
        method: 'POST',
        body: JSON.stringify({
          roleTitle: vacRole,
          skillName: vacSkill,
          slotsNeeded: vacSlots,
          isReplacement: vacReplacement,
        }),
      });
      setVacOpen(false);
      setVacRole('');
      setVacSkill('');
      setVacReplacement(false);
      setStatusMsg('Vacant position published!');
      await loadTeam();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post vacancy');
    }
  };

  const handleDecision = async (applicationId: number, decision: 'accepted' | 'rejected') => {
    setErrorMsg('');
    try {
      await apiRequest(`/teams/applications/${applicationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      setStatusMsg(`Request ${decision}.`);
      await loadTeam();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    try {
      const res = await apiRequest<{ message: MessageItem }>(`/messages/team/${teamId}`, {
        method: 'POST',
        body: JSON.stringify({ content: chatText }),
      });
      setMessages((prev) =>
        prev.some((m) => m.messageId === res.message.messageId)
          ? prev
          : [...prev, res.message]
      );
      setChatText('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send message');
    }
  };

  const handleLeaveTeam = async () => {
    try {
      await apiRequest(`/teams/${teamId}/leave`, {
        method: 'POST',
        body: JSON.stringify({ postReplacementVacancy: true }),
      });
      setStatusMsg('You left the team and a replacement vacancy was posted.');
      await loadTeam();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to leave team');
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbTarget) return;
    try {
      await apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify({
          teamId,
          toUserId: fbTarget.userId,
          rating: fbRating,
          comment: fbComment,
        }),
      });
      setFbTarget(null);
      setFbComment('');
      setStatusMsg(`Feedback saved for ${fbTarget.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit feedback');
    }
  };

  if (!team) {
    return (
      <div className="teamup-container py-12 text-center text-sm text-slate-500">
        {errorMsg || 'Loading team workspace...'}
      </div>
    );
  }

  const openReqs = requirements.filter((r) => r.status === 'open');
  const pendingApps = applications.filter((a) => a.status === 'pending');

  return (
    <div className="teamup-container py-8 space-y-6">
      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Header Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-sky-50 px-3 py-0.5 text-xs font-semibold text-[#0f4c81]">
              {team.eventCategory} • {team.eventTitle} ({formatDisplayDate(team.eventDate)})
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {team.teamName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{team.description}</p>
            <p className="mt-2 text-xs text-slate-500">
              Leader: <strong>{team.leaderName}</strong> • {members.length}/{team.maxMembers}{' '}
              members • Status: <strong className="capitalize">{team.status}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!permissions.isMember && (
              <button
                type="button"
                onClick={() => setApplyOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
              >
                <UserPlus className="h-4 w-4" /> Request to Join
              </button>
            )}
            {permissions.isLeader && (
              <button
                type="button"
                onClick={() => setVacOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" /> Post Vacant Role
              </button>
            )}
            {permissions.isMember && !permissions.isLeader && (
              <button
                type="button"
                onClick={handleLeaveTeam}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <LogOut className="h-4 w-4" /> Leave Team
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Roster + Open Vacancies + Applications */}
        <div className="space-y-6 lg:col-span-2">
          {/* Open & Replacement Vacancies */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Team Roles &amp; Vacant Positions
            </h2>
            {requirements.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No specific open roles listed yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {requirements.map((req) => (
                  <div
                    key={req.reqId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{req.roleTitle}</span>
                        {Boolean(req.isReplacement) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            <AlertCircle className="h-3 w-3" /> Replacement Needed
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        Required skill: <strong>{req.skillName}</strong> • Filled{' '}
                        {req.slotsFilled}/{req.slotsNeeded}
                      </p>
                    </div>
                    {req.status === 'open' && !permissions.isMember ? (
                      <button
                        type="button"
                        onClick={() => {
                          setApplyReqId(req.reqId);
                          setApplyOpen(true);
                        }}
                        className="rounded-xl bg-[#0f4c81] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0b3a63]"
                      >
                        Apply for Role
                      </button>
                    ) : (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-600">
                        {req.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Team Members Roster */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Team Members ({members.length})</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {members.map((m) => (
                <div key={m.membershipId} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/students/${m.userId}`}
                        className="font-bold text-slate-900 hover:text-[#0f4c81]"
                      >
                        {m.name}
                      </Link>
                      {m.userId === team.leaderId && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Crown className="h-3 w-3" /> Leader
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {m.memberRole} • {m.branch} (Sem {m.semester})
                    </p>
                  </div>

                  {permissions.isMember && m.userId !== user?.userId && (
                    <button
                      type="button"
                      onClick={() => setFbTarget(m)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Star className="h-3.5 w-3.5 text-amber-500" /> Rate Collaborator
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Leader Application Management / Student Request Status */}
          {applications.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">
                {permissions.isLeader
                  ? `Join Requests & Invitations (${pendingApps.length} pending)`
                  : 'Your Request Status'}
              </h2>
              <div className="mt-4 space-y-3">
                {applications.map((app) => (
                  <div
                    key={app.applicationId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {app.name || user?.name}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({app.applicationType === 'invitation' ? 'Invitation' : 'Join Request'}
                          {app.roleTitle ? ` • ${app.roleTitle}` : ''})
                        </span>
                      </div>
                      {app.message && <p className="mt-1 text-xs text-slate-600">"{app.message}"</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      {app.status === 'pending' &&
                      ((permissions.isLeader && app.applicationType === 'join_request') ||
                        (!permissions.isLeader &&
                          app.applicationType === 'invitation' &&
                          app.userId === user?.userId)) ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDecision(app.applicationId, 'accepted')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(app.applicationId, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold capitalize text-slate-700">
                          {app.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Live Team Workspace Chat */}
        <section className="flex h-[540px] flex-col rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
            <MessageSquare className="h-5 w-5 text-[#0f4c81]" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Team Workspace Chat</h2>
              <p className="text-[11px] text-slate-500">
                Real-time Socket.IO room • Members only
              </p>
            </div>
          </div>

          {!permissions.isMember ? (
            <div className="flex flex-1 items-center justify-center text-center text-xs text-slate-500">
              Only active team members can read or send team workspace messages.
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Start coordinating tasks and event prep with your teammates!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === user?.userId;
                    return (
                      <div
                        key={m.messageId}
                        className={`rounded-2xl p-3 text-xs ${
                          isMine
                            ? 'ml-6 bg-[#0f4c81] text-white'
                            : 'mr-6 bg-slate-100 text-slate-800'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-[10px] opacity-80">
                          <span className="font-bold">{m.senderName}</span>
                          <span>{formatRelativeTime(m.sentAt)}</span>
                        </div>
                        <p className="leading-relaxed">{m.content}</p>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendChat} className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a message to teammates..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#0f4c81] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-xl bg-[#0f4c81] px-3.5 py-2 text-white hover:bg-[#0b3a63]"
                  aria-label="Send team message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {/* Modals */}
      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={`Join ${team.teamName}`}>
        <form onSubmit={handleApply} className="space-y-4">
          {openReqs.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Select Open Role (Optional)
              </label>
              <select
                value={applyReqId}
                onChange={(e) => setApplyReqId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">General Team Member</option>
                {openReqs.map((r) => (
                  <option key={r.reqId} value={r.reqId}>
                    {r.roleTitle} ({r.skillName})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Pitch Your Skills &amp; Availability
            </label>
            <textarea
              rows={3}
              required
              value={applyMessage}
              onChange={(e) => setApplyMessage(e.target.value)}
              placeholder="Tell the team leader how you can contribute..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0f4c81] py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Submit Join Request
          </button>
        </form>
      </Modal>

      <Modal open={vacOpen} onClose={() => setVacOpen(false)} title="Post Vacant Team Position">
        <form onSubmit={handlePostVacancy} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Role Title</label>
            <input
              type="text"
              required
              value={vacRole}
              onChange={(e) => setVacRole(e.target.value)}
              placeholder="e.g., Backend Developer"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Required Skill
              </label>
              <input
                type="text"
                required
                value={vacSkill}
                onChange={(e) => setVacSkill(e.target.value)}
                placeholder="e.g., Node.js"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Open Slots</label>
              <input
                type="number"
                min={1}
                max={6}
                value={vacSlots}
                onChange={(e) => setVacSlots(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={vacReplacement}
              onChange={(e) => setVacReplacement(e.target.checked)}
            />
            Urgent replacement for a member who dropped out
          </label>
          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Publish Vacancy
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(fbTarget)}
        onClose={() => setFbTarget(null)}
        title={`Rate ${fbTarget?.name ?? ''}`}
      >
        <form onSubmit={handleFeedback} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Collaboration Rating (1–5)
            </label>
            <select
              value={fbRating}
              onChange={(e) => setFbRating(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Star{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Feedback Comment
            </label>
            <textarea
              rows={3}
              required
              value={fbComment}
              onChange={(e) => setFbComment(e.target.value)}
              placeholder="Share constructive feedback on teamwork and reliability..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0f4c81] py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Submit Feedback
          </button>
        </form>
      </Modal>
    </div>
  );
}

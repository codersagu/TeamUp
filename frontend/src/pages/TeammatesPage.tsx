import React, { useEffect, useState } from 'react';
import { Compass, Search, Sparkles } from 'lucide-react';
import { Modal } from '../components/Modal';
import { StudentCard } from '../components/StudentCard';
import { useAuth } from '../context/AuthContext';
import type { StudentProfile, TeamSummary } from '../types';
import { apiRequest } from '../utils/api';

export function TeammatesPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'search' | 'recommended'>('search');
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [recommendations, setRecommendations] = useState<StudentProfile[]>([]);
  const [myLedTeams, setMyLedTeams] = useState<TeamSummary[]>([]);

  const [q, setQ] = useState('');
  const [skill, setSkill] = useState('');
  const [branch, setBranch] = useState('');
  const [availability, setAvailability] = useState('');
  const [crossCollege, setCrossCollege] = useState(true);
  const [recSkills, setRecSkills] = useState('');

  const [inviteTarget, setInviteTarget] = useState<StudentProfile | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<number | ''>('');
  const [inviteMsg, setInviteMsg] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState('');

  const searchStudents = async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (skill.trim()) params.set('skill', skill.trim());
    if (branch.trim()) params.set('branch', branch.trim());
    if (availability) params.set('availability', availability);
    params.set('crossCollege', String(crossCollege));
    try {
      const data = await apiRequest<{ students: StudentProfile[] }>(
        `/students?${params.toString()}`
      );
      setStudents(data.students);
    } catch {
      setStudents([]);
    }
  };

  const loadRecommendations = async () => {
    const params = new URLSearchParams();
    if (recSkills.trim()) params.set('skills', recSkills.trim());
    try {
      const data = await apiRequest<{ recommendations: StudentProfile[] }>(
        `/students/recommendations?${params.toString()}`
      );
      setRecommendations(data.recommendations);
    } catch {
      setRecommendations([]);
    }
  };

  useEffect(() => {
    searchStudents();
    loadRecommendations();
    apiRequest<{ teams: TeamSummary[] }>('/teams')
      .then((d) => {
        const led = d.teams.filter((t) => t.leaderId === user?.userId);
        setMyLedTeams(led);
        if (led.length > 0) setSelectedTeamId(led[0].teamId);
      })
      .catch(() => {});
  }, [user?.userId]);

  useEffect(() => {
    searchStudents();
  }, [availability, crossCollege]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget || !selectedTeamId) return;
    setInviteFeedback('');
    try {
      await apiRequest(`/teams/${selectedTeamId}/invite`, {
        method: 'POST',
        body: JSON.stringify({
          userId: inviteTarget.userId,
          message: inviteMsg,
        }),
      });
      setInviteFeedback(`Invitation sent to ${inviteTarget.name}!`);
      setInviteMsg('');
      setTimeout(() => {
        setInviteTarget(null);
        setInviteFeedback('');
      }, 900);
    } catch (err) {
      setInviteFeedback(err instanceof Error ? err.message : 'Failed to send invitation');
    }
  };

  return (
    <div className="teamup-container py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Find Teammates
          </h1>
          <p className="text-sm text-slate-600">
            Search students by skills, branch, and availability — or view explainable skill matches.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setTab('search')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'search' ? 'bg-white text-[#0f4c81] shadow-xs' : 'text-slate-600'
            }`}
          >
            <Compass className="h-4 w-4" /> Directory Search
          </button>
          <button
            type="button"
            onClick={() => setTab('recommended')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'recommended' ? 'bg-white text-[#0f4c81] shadow-xs' : 'text-slate-600'
            }`}
          >
            <Sparkles className="h-4 w-4 text-amber-500" /> Smart Recommendations
          </button>
        </div>
      </div>

      {tab === 'search' ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              searchStudents();
            }}
            className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Name, USN, interest..."
                className="w-full py-2 text-sm focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="Skill (e.g., React, Python)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none"
            />
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="Department (e.g., Computer)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none"
            />
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Any Availability</option>
              <option value="Looking for Team">Looking for Team</option>
              <option value="Available">Available</option>
              <option value="Busy">Busy</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b3a63]"
            >
              Apply Filters
            </button>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:col-span-2 lg:col-span-5">
              <input
                type="checkbox"
                checked={crossCollege}
                onChange={(e) => setCrossCollege(e.target.checked)}
              />
              Include cross-college students who opted into cross-campus discovery
            </label>
          </form>

          <div className="teamup-card-grid">
            {students.map((student) => (
              <StudentCard
                key={student.userId}
                student={student}
                onInvite={
                  myLedTeams.length > 0 && student.userId !== user?.userId
                    ? (s) => setInviteTarget(s)
                    : undefined
                }
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadRecommendations();
            }}
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"
          >
            <input
              type="text"
              value={recSkills}
              onChange={(e) => setRecSkills(e.target.value)}
              placeholder="Target skills (comma-separated, e.g., React, Figma, Machine Learning)"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0f4c81] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0b3a63]"
            >
              Match Teammates
            </button>
          </form>

          <div className="teamup-card-grid">
            {recommendations.map((student) => (
              <StudentCard
                key={student.userId}
                student={student}
                onInvite={
                  myLedTeams.length > 0 && student.userId !== user?.userId
                    ? (s) => setInviteTarget(s)
                    : undefined
                }
              />
            ))}
          </div>
        </>
      )}

      <Modal
        open={Boolean(inviteTarget)}
        onClose={() => {
          setInviteTarget(null);
          setInviteFeedback('');
        }}
        title={`Invite ${inviteTarget?.name ?? ''} to a Team`}
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          {inviteFeedback && (
            <div className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-[#0f4c81]">
              {inviteFeedback}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Select Your Team
            </label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {myLedTeams.map((t) => (
                <option key={t.teamId} value={t.teamId}>
                  {t.teamName} ({t.eventTitle})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Invitation Note
            </label>
            <textarea
              rows={3}
              value={inviteMsg}
              onChange={(e) => setInviteMsg(e.target.value)}
              placeholder="Explain which role you are inviting them for..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0f4c81] py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Send Invitation
          </button>
        </form>
      </Modal>
    </div>
  );
}

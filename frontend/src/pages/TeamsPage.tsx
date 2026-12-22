import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { Modal } from '../components/Modal';
import { TeamCard } from '../components/TeamCard';
import { useAuth } from '../context/AuthContext';
import type { EventItem, TeamSummary } from '../types';
import { apiRequest } from '../utils/api';

export function TeamsPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [q, setQ] = useState('');
  const [skill, setSkill] = useState('');
  const [hasVacancy, setHasVacancy] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [teamName, setTeamName] = useState('');
  const [eventId, setEventId] = useState<number>(1);
  const [description, setDescription] = useState('');
  const [maxMembers, setMaxMembers] = useState(4);
  const [roleTitle, setRoleTitle] = useState('Full-Stack Developer');
  const [skillName, setSkillName] = useState('React');
  const [formError, setFormError] = useState('');

  const loadTeams = async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (skill.trim()) params.set('skill', skill.trim());
    if (hasVacancy) params.set('hasVacancy', 'true');
    try {
      const data = await apiRequest<{ teams: TeamSummary[] }>(`/teams?${params.toString()}`);
      setTeams(data.teams);
    } catch {
      setTeams([]);
    }
  };

  useEffect(() => {
    loadTeams();
  }, [hasVacancy]);

  useEffect(() => {
    apiRequest<{ events: EventItem[] }>('/events')
      .then((d) => {
        setEvents(d.events);
        if (d.events.length > 0) setEventId(d.events[0].eventId);
      })
      .catch(() => {});
  }, []);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const data = await apiRequest<{ teamId: number }>('/teams', {
        method: 'POST',
        body: JSON.stringify({
          teamName,
          eventId,
          description,
          maxMembers,
          requirements:
            roleTitle.trim() && skillName.trim()
              ? [{ roleTitle, skillName, slotsNeeded: 1 }]
              : [],
        }),
      });
      await refreshUser();
      setCreateOpen(false);
      navigate(`/teams/${data.teamId}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create team');
    }
  };

  return (
    <div className="teamup-container py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Teams &amp; Open Vacancies
          </h1>
          <p className="text-sm text-slate-600">
            Find teams actively recruiting members or filling last-minute replacement roles.
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            <Plus className="h-4 w-4" /> Create Team
          </button>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadTeams();
        }}
        className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search team or event name..."
            className="w-full py-2 text-sm focus:outline-none"
          />
        </div>
        <input
          type="text"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="Required skill (e.g., UI/UX, Python)"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={hasVacancy}
            onChange={(e) => setHasVacancy(e.target.checked)}
          />
          Only show teams with open vacancies
        </label>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Filter
        </button>
      </form>

      {teams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No teams matched your filters.
        </div>
      ) : (
        <div className="teamup-card-grid">
          {teams.map((t) => (
            <TeamCard key={t.teamId} team={t} />
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a New Team">
        <form onSubmit={handleCreateTeam} className="space-y-3.5">
          {formError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{formError}</div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Team Name</label>
            <input
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Event</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {events.map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Max Members</label>
              <input
                type="number"
                min={2}
                max={12}
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                First Open Skill
              </label>
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              First Open Role Title
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0f4c81] py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Create Team
          </button>
        </form>
      </Modal>
    </div>
  );
}

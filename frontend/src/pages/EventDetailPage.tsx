import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Plus, Users } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import type { EventItem, TeamRequirement } from '../types';
import { apiRequest } from '../utils/api';
import { formatDisplayDate, getCategoryBadgeClass } from '../utils/helpers';

interface EventTeamRow {
  teamId: number;
  teamName: string;
  description: string;
  maxMembers: number;
  currentMembers: number;
  status: string;
  leaderName: string;
  collegeShortName: string;
  requirements: TeamRequirement[];
}

export function EventDetailPage() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [teams, setTeams] = useState<EventTeamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [teamName, setTeamName] = useState('');
  const [description, setDescription] = useState('');
  const [leaderRole, setLeaderRole] = useState('Team Leader');
  const [reqRole, setReqRole] = useState('Frontend Developer');
  const [reqSkill, setReqSkill] = useState('React');
  const [reqSlots, setReqSlots] = useState(1);
  const [formError, setFormError] = useState('');

  const loadEvent = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ event: EventItem; teams: EventTeamRow[] }>(
        `/events/${id}`
      );
      setEvent(data.event);
      setTeams(data.teams);
    } catch {
      setEvent(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setFormError('');
    try {
      const data = await apiRequest<{ teamId: number }>('/teams', {
        method: 'POST',
        body: JSON.stringify({
          teamName,
          description,
          eventId: event.eventId,
          maxMembers: event.maxTeamSize,
          leaderRole,
          requirements:
            reqRole.trim() && reqSkill.trim()
              ? [{ roleTitle: reqRole, skillName: reqSkill, slotsNeeded: reqSlots }]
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

  if (loading) {
    return <div className="teamup-container py-12 text-center text-sm text-slate-500">Loading event...</div>;
  }

  if (!event) {
    return <div className="teamup-container py-12 text-center text-sm text-slate-500">Event not found.</div>;
  }

  return (
    <div className="teamup-container py-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${getCategoryBadgeClass(
                event.category
              )}`}
            >
              {event.category}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {event.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Organized by {event.organizer} • {event.collegeName || 'Inter-College Event'}
            </p>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
            >
              <Plus className="h-4 w-4" />
              Create a Team
            </button>
          ) : (
            <Link
              to="/auth"
              className="rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Sign In to Form a Team
            </Link>
          )}
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-700">{event.description}</p>

        <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <Calendar className="h-4 w-4 text-[#0f4c81]" />
            <span>{formatDisplayDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <MapPin className="h-4 w-4 text-teal-600" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <Users className="h-4 w-4 text-amber-600" />
            <span>
              Team Size: {event.minTeamSize}–{event.maxTeamSize} members
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-600">
          <CheckCircle2 className="h-4 w-4 text-teal-600" />
          <span>
            <strong>Eligibility:</strong> {event.eligibility}
          </span>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Participating Teams ({teams.length})
        </h2>

        {teams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No teams created for this event yet. Be the first to create one!
          </div>
        ) : (
          <div className="teamup-card-grid">
            {teams.map((t) => (
              <article
                key={t.teamId}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">{t.teamName}</h3>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#0f4c81]">
                      {t.currentMembers}/{t.maxMembers}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Led by {t.leaderName} ({t.collegeShortName})
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{t.description}</p>
                  {t.requirements.filter((r) => r.status === 'open').length > 0 && (
                    <div className="mt-3 space-y-1">
                      <p className="text-[11px] font-semibold uppercase text-slate-500">
                        Open Roles
                      </p>
                      {t.requirements
                        .filter((r) => r.status === 'open')
                        .map((r) => (
                          <div
                            key={r.reqId}
                            className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                          >
                            {r.roleTitle} • {r.skillName}
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <Link
                  to={`/teams/${t.teamId}`}
                  className="mt-4 block rounded-xl bg-[#0f4c81] py-2 text-center text-xs font-semibold text-white hover:bg-[#0b3a63]"
                >
                  View Team &amp; Join
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`Create Team for ${event.title}`}
      >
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
              placeholder="e.g., Campus Innovators"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Your Role</label>
            <input
              type="text"
              required
              value={leaderRole}
              onChange={(e) => setLeaderRole(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Team Goal / Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what your team is building or aiming for..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-bold text-slate-700">Initial Open Vacancy (Optional)</p>
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={reqRole}
                onChange={(e) => setReqRole(e.target.value)}
                placeholder="Role Title"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={reqSkill}
                onChange={(e) => setReqSkill(e.target.value)}
                placeholder="Required Skill"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                min={1}
                max={5}
                value={reqSlots}
                onChange={(e) => setReqSlots(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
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

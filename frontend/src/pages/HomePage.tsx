import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  Compass,
  Handshake,
  Search,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { EventCard } from '../components/EventCard';
import { TeamCard } from '../components/TeamCard';
import type { EventItem, TeamSummary } from '../types';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [teams, setTeams] = useState<TeamSummary[]>([]);

  useEffect(() => {
    apiRequest<{ events: EventItem[] }>('/events')
      .then((d) => setEvents(d.events.slice(0, 3)))
      .catch(() => {});
    apiRequest<{ teams: TeamSummary[] }>('/teams?hasVacancy=true')
      .then((d) => setTeams(d.teams.slice(0, 3)))
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/events?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const categories = [
    { name: 'Hackathon', desc: 'Build • Code • Pitch', icon: Sparkles },
    { name: 'Coding', desc: 'Algorithms • ICPC • Labs', icon: Code2 },
    { name: 'Sports', desc: 'Play • Compete • Grow', icon: Trophy },
    { name: 'Cultural', desc: 'Create • Perform • Share', icon: Award },
    { name: 'Project', desc: 'Research • Capstone • SDG', icon: BookOpen },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="teamup-hero-gradient py-16 text-white sm:py-20">
        <div className="teamup-container">
          <div className="max-w-3xl">
            <span className="teamup-glass-badge inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold text-teal-100">
              <BookOpen className="h-3.5 w-3.5" />
              SDG 4 — Quality Education • Target 4.4
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Find your team. Take part. Build something remarkable.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-sky-100 sm:text-lg">
              TeamUp helps students discover hackathons, coding competitions, sports, cultural
              events, and academic projects — match with teammates by skills and availability, and
              fill last-minute team vacancies effortlessly.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-7 flex flex-col gap-2.5 rounded-2xl bg-white p-2 shadow-xl sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hackathons, coding contests, sports, or skills..."
                  className="w-full py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#0f4c81] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0b3a63]"
              >
                Explore Events
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/teams' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-400"
              >
                {user ? 'Browse Open Vacancies' : 'Create Student Profile'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={user ? '/teammates' : '/events'}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Compass className="h-4 w-4" />
                {user ? 'Find Teammates by Skill' : 'View All Events'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="teamup-container -mt-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/events?category=${encodeURIComponent(cat.name)}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0f4c81] hover:shadow-md"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0f4c81]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{cat.name}</h2>
                  <p className="text-xs text-slate-500">{cat.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Events */}
      <section className="teamup-container mt-14">
        <div className="teamup-flex-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Opportunities</h2>
            <p className="text-sm text-slate-600">
              Discover upcoming competitions and events looking for student teams.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0f4c81] hover:underline"
          >
            All Events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {events.length > 0 ? (
          <div className="teamup-card-grid">
            {events.map((ev) => (
              <EventCard key={ev.eventId} event={ev} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Connect MySQL and run <code className="rounded bg-slate-100 px-1.5 py-0.5">npm run db:init</code> to load featured events and open teams.
          </div>
        )}
      </section>

      {/* Teams with Open Vacancies */}
      <section className="teamup-container mt-14">
        <div className="teamup-flex-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Teams Seeking Teammates</h2>
            <p className="text-sm text-slate-600">
              Step into open roles or help replace a teammate who had to drop out.
            </p>
          </div>
          <Link
            to="/teams"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0f4c81] hover:underline"
          >
            All Teams <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {teams.length > 0 && (
          <div className="teamup-card-grid">
            {teams.map((team) => (
              <TeamCard key={team.teamId} team={team} />
            ))}
          </div>
        )}
      </section>

      {/* SDG 4 & SDG 17 Impact */}
      <section className="teamup-container mt-16">
        <div className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-xs md:grid-cols-2">
          <div className="flex gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Primary Goal • SDG 4
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                Quality Education &amp; Inclusive Collaboration
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every student deserves access to team-based learning and skill growth — even if
                they do not already have a group of friends to participate with.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-[#0f4c81]">
              <Handshake className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c81]">
                Supporting Goal • SDG 17
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                Campus &amp; Inter-College Partnerships
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Connects students, team leaders, event organizers, and faculty coordinators across
                college communities with controlled privacy settings.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { EventCard } from '../components/EventCard';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import type { EventItem } from '../types';
import { apiRequest } from '../utils/api';

const CATEGORIES = ['All', 'Hackathon', 'Coding', 'Sports', 'Cultural', 'Project'] as const;

export function EventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [newCategory, setNewCategory] = useState<EventItem['category']>('Hackathon');
  const [eventDate, setEventDate] = useState('2027-03-01');
  const [venue, setVenue] = useState('');
  const [description, setDescription] = useState('');
  const [eligibility, setEligibility] = useState('Open to all undergraduate students');
  const [minTeamSize, setMinTeamSize] = useState(2);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [isInterCollege, setIsInterCollege] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchEvents = async (searchText: string, cat: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchText.trim()) params.set('q', searchText.trim());
      if (cat && cat !== 'All') params.set('category', cat);
      const data = await apiRequest<{ events: EventItem[] }>(`/events?${params.toString()}`);
      setEvents(data.events);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(q, category);
  }, [category]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (category !== 'All') next.set('category', category);
    setSearchParams(next);
    fetchEvents(q, category);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await apiRequest('/events', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category: newCategory,
          eventDate,
          venue,
          description,
          eligibility,
          minTeamSize,
          maxTeamSize,
          isInterCollege,
        }),
      });
      setCreateOpen(false);
      setTitle('');
      setVenue('');
      setDescription('');
      await fetchEvents(q, category);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish event');
    }
  };

  return (
    <div className="teamup-container py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Events &amp; Competitions
          </h1>
          <p className="text-sm text-slate-600">
            Browse hackathons, coding contests, sports tournaments, cultural fests, and projects.
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0b3a63]"
          >
            <Plus className="h-4 w-4" />
            Publish Event
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="mb-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by event name, venue, or organizer..."
              className="w-full py-2 text-sm focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-[#0f4c81] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No matching events found. Try clearing your filters or publishing a new event.
        </div>
      ) : (
        <div className="teamup-card-grid">
          {events.map((ev) => (
            <EventCard key={ev.eventId} event={ev} />
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Publish Team Event">
        <form onSubmit={handleCreateEvent} className="space-y-3.5">
          {formError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{formError}</div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Event Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as EventItem['category'])}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Hackathon">Hackathon</option>
                <option value="Coding">Coding</option>
                <option value="Sports">Sports</option>
                <option value="Cultural">Cultural</option>
                <option value="Project">Project</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Event Date</label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Venue</label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., KLE Tech Main Auditorium"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Min Team Size</label>
              <input
                type="number"
                min={1}
                max={12}
                value={minTeamSize}
                onChange={(e) => setMinTeamSize(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Max Team Size</label>
              <input
                type="number"
                min={1}
                max={12}
                value={maxTeamSize}
                onChange={(e) => setMaxTeamSize(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Eligibility</label>
            <input
              type="text"
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={isInterCollege}
              onChange={(e) => setIsInterCollege(e.target.checked)}
            />
            Open as an Inter-College Event
          </label>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0f4c81] py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Publish Event
          </button>
        </form>
      </Modal>
    </div>
  );
}

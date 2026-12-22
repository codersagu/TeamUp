import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import type { EventItem } from '../types';
import { formatDisplayDate, getCategoryBadgeClass } from '../utils/helpers';

export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {event.collegeShortName || 'Inter-College'}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-slate-900 line-clamp-2">{event.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-2">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-[#0f4c81]" />
            <span>{formatDisplayDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-amber-600" />
            <span>
              Team size {event.minTeamSize}–{event.maxTeamSize} • {event.teamsCount ?? 0} team(s) •{' '}
              <strong className="text-teal-700">{event.openVacanciesCount ?? 0} open role(s)</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-3">
        <Link
          to={`/events/${event.eventId}`}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-[#0f4c81] transition hover:bg-sky-50"
        >
          View Event &amp; Teams
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

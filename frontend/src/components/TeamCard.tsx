import { Link } from 'react-router-dom';
import { ArrowRight, Crown, Users, AlertCircle } from 'lucide-react';
import type { TeamSummary } from '../types';
import { getCategoryBadgeClass } from '../utils/helpers';

export function TeamCard({ team }: { team: TeamSummary }) {
  const openReqs = team.requirements.filter(
    (r) => r.status === 'open' && r.slotsFilled < r.slotsNeeded
  );
  const openSlots = openReqs.reduce((sum, r) => sum + (r.slotsNeeded - r.slotsFilled), 0);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getCategoryBadgeClass(
              team.eventCategory
            )}`}
          >
            {team.eventCategory}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              openSlots > 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {openSlots > 0 ? `${openSlots} Open Slot${openSlots > 1 ? 's' : ''}` : team.status}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-slate-900">{team.teamName}</h3>
        <p className="text-xs font-medium text-[#0f4c81]">{team.eventTitle}</p>

        {team.description && (
          <p className="mt-2 text-sm text-slate-600 line-clamp-2">{team.description}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Crown className="h-3.5 w-3.5 text-amber-500" />
            {team.leaderName}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-teal-600" />
            {team.currentMembers}/{team.maxMembers} members
          </span>
        </div>

        {openReqs.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Vacant Roles
            </p>
            {openReqs.slice(0, 3).map((req) => (
              <div
                key={req.reqId}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <span className="font-medium text-slate-800">
                  {req.roleTitle}{' '}
                  <span className="text-slate-500">({req.skillName})</span>
                </span>
                {Boolean(req.isReplacement) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    <AlertCircle className="h-3 w-3" />
                    Replacement
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <Link
          to={`/teams/${team.teamId}`}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f4c81] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#0b3a63]"
        >
          Open Team &amp; Apply
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

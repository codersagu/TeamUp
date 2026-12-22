import { Link } from 'react-router-dom';
import { GraduationCap, Sparkles, UserPlus } from 'lucide-react';
import type { StudentProfile } from '../types';
import { getAvailabilityBadgeClass, getMatchScoreColor } from '../utils/helpers';

export function StudentCard({
  student,
  onInvite,
}: {
  student: StudentProfile;
  onInvite?: (student: StudentProfile) => void;
}) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              to={`/students/${student.userId}`}
              className="text-base font-bold text-slate-900 hover:text-[#0f4c81]"
            >
              {student.name}
            </Link>
            <p className="text-xs text-slate-500">
              {student.usn} • {student.collegeShortName}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getAvailabilityBadgeClass(
              student.availability
            )}`}
          >
            {student.availability}
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600">
          <GraduationCap className="h-3.5 w-3.5 text-[#0f4c81]" />
          <span>
            {student.branch} • Sem {student.semester}
          </span>
        </div>

        {typeof student.matchScore === 'number' && (
          <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Compatibility Match
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-xs font-bold ${getMatchScoreColor(
                  student.matchScore
                )}`}
              >
                {student.matchScore}%
              </span>
            </div>
            {student.matchReasons && student.matchReasons.length > 0 && (
              <ul className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
                {student.matchReasons.slice(0, 2).map((reason, idx) => (
                  <li key={idx}>• {reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {student.bio && (
          <p className="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-2">{student.bio}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {student.skills.slice(0, 5).map((skill) => (
            <span
              key={skill.skillId}
              className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-[#0f4c81]"
            >
              {skill.skillName}
            </span>
          ))}
          {student.skills.length === 0 && (
            <span className="text-[11px] italic text-slate-400">No skills listed yet</span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
        <Link
          to={`/students/${student.userId}`}
          className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          View Profile
        </Link>
        {onInvite && (
          <button
            type="button"
            onClick={() => onInvite(student)}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#0f4c81] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b3a63]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Invite
          </button>
        )}
      </div>
    </article>
  );
}

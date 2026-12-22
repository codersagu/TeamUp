import { useEffect, useState } from 'react';
import { Building2, Megaphone, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { CollegeItem } from '../types';
import { apiRequest } from '../utils/api';
import { formatDisplayDate } from '../utils/helpers';

interface AnnouncementItem {
  announcementId: number;
  collegeShortName: string;
  title: string;
  content: string;
  authorName: string;
  createdAt: string;
}

export function CommunityPage() {
  const { user } = useAuth();
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  useEffect(() => {
    apiRequest<{ colleges: CollegeItem[] }>('/colleges')
      .then((d) => setColleges(d.colleges))
      .catch(() => {});
    apiRequest<{ announcements: AnnouncementItem[] }>('/colleges/announcements')
      .then((d) => setAnnouncements(d.announcements))
      .catch(() => {});
  }, []);

  return (
    <div className="teamup-container py-8 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
          <Building2 className="h-3.5 w-3.5" />
          {user?.collegeName}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          College Community &amp; Partner Campuses
        </h1>
        <p className="text-sm text-slate-600">
          Stay updated with campus announcements and controlled cross-college collaboration.
        </p>
      </div>

      {/* Campus Announcements */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
          <Megaphone className="h-5 w-5 text-[#0f4c81]" />
          Campus Announcements
        </h2>

        {announcements.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No campus announcements posted yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {announcements.map((a) => (
              <article key={a.announcementId} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900">{a.title}</h3>
                  <span className="text-xs text-slate-500">
                    {a.authorName} • {formatDisplayDate(a.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{a.content}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Participating Colleges */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Participating Colleges</h2>
        <div className="teamup-card-grid">
          {colleges.map((c) => (
            <article key={c.collegeId} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-[#0f4c81]">
                  {c.shortName}
                </span>
                <span className="text-xs text-slate-500">{c.city}</span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">{c.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{c.description}</p>
              <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-teal-600" /> {c.studentCount ?? 0} students
                </span>
                <span>{c.teamCount ?? 0} teams</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

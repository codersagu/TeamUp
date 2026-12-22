import React, { useEffect, useState } from 'react';
import { Megaphone, ShieldAlert, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

interface AdminUserRow {
  userId: number;
  name: string;
  email: string;
  usn: string;
  role: string;
  accountStatus: 'active' | 'suspended' | 'pending';
  collegeShortName: string;
}

interface ReportRow {
  reportId: number;
  reason: string;
  details: string;
  status: string;
  reporterName: string;
  reportedUserName: string;
}

export function AdminPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadAdmin = async () => {
    try {
      const data = await apiRequest<{ users: AdminUserRow[]; reports: ReportRow[] }>(
        '/admin/overview'
      );
      setUsers(data.users);
      setReports(data.reports);
    } catch {
      // Ignore error
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/colleges/announcements', {
        method: 'POST',
        body: JSON.stringify({ title: annTitle, content: annContent }),
      });
      setAnnTitle('');
      setAnnContent('');
      setFeedbackMsg('Campus announcement published!');
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'Failed to publish');
    }
  };

  const toggleUserStatus = async (u: AdminUserRow) => {
    const nextStatus = u.accountStatus === 'active' ? 'suspended' : 'active';
    await apiRequest(`/admin/users/${u.userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAdmin();
  };

  const resolveReport = async (reportId: number, status: 'resolved' | 'dismissed') => {
    await apiRequest(`/admin/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAdmin();
  };

  return (
    <div className="teamup-container py-8 space-y-8">
      <div>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {user?.role === 'platform_admin' ? 'Platform Administrator' : 'College Administrator'}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
          Administration &amp; Moderation
        </h1>
      </div>

      {feedbackMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {feedbackMsg}
        </div>
      )}

      {/* Publish Campus Announcement */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
          <Megaphone className="h-5 w-5 text-[#0f4c81]" />
          Publish College Announcement
        </h2>
        <form onSubmit={handlePublishAnnouncement} className="mt-4 space-y-3">
          <input
            type="text"
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement title"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <textarea
            rows={2}
            required
            value={annContent}
            onChange={(e) => setAnnContent(e.target.value)}
            placeholder="Message for students in your college community..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0f4c81] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0b3a63]"
          >
            Publish Announcement
          </button>
        </form>
      </section>

      {/* Moderation Reports */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          Moderation Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No reports filed.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {reports.map((r) => (
              <div
                key={r.reportId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {r.reportedUserName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      reported by {r.reporterName}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-rose-700">{r.reason}</p>
                  {r.details && <p className="mt-1 text-xs text-slate-600">{r.details}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {r.status === 'open' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => resolveReport(r.reportId, 'resolved')}
                        className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveReport(r.reportId, 'dismissed')}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        Dismiss
                      </button>
                    </>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-600">
                      {r.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Accounts List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
          <Users className="h-5 w-5 text-[#0f4c81]" />
          Community Members ({users.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">USN</th>
                <th className="py-2 pr-3">Campus</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.userId}>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{u.name}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{u.usn}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{u.collegeShortName}</td>
                  <td className="py-2.5 pr-3 capitalize text-slate-600">
                    {u.role.replace('_', ' ')}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        u.accountStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.accountStatus}
                    </span>
                  </td>
                  <td className="py-2.5">
                    {u.role !== 'platform_admin' && u.userId !== user?.userId && (
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

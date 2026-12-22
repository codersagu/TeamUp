import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Handshake, KeyRound, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { CollegeItem } from '../types';
import { apiRequest } from '../utils/api';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [usn, setUsn] = useState('');
  const [collegeId, setCollegeId] = useState<number>(1);
  const [branch, setBranch] = useState('Computer Science & Engineering');
  const [semester, setSemester] = useState<number>(4);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ colleges: CollegeItem[] }>('/auth/colleges')
      .then((data) => {
        setColleges(data.colleges);
        if (data.colleges.length > 0) {
          setCollegeId(data.colleges[0].collegeId);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, usn, collegeId, branch, semester });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="teamup-container py-12">
      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 md:col-span-3">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f4c81] text-white">
                <Handshake className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  {mode === 'login' ? 'Sign in to TeamUp' : 'Create Student Account'}
                </h1>
                <p className="text-xs text-slate-500">
                  {mode === 'login'
                    ? 'Access your teams, vacancies, and collaborator matches'
                    : 'Join your college community and start collaborating'}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-[#0f4c81] shadow-xs' : 'text-slate-600'
              }`}
            >
              <KeyRound className="h-4 w-4" /> Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-white text-[#0f4c81] shadow-xs' : 'text-slate-600'
              }`}
            >
              <UserPlus className="h-4 w-4" /> Register
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Supreeth Kumashikar"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0f4c81] focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      USN / Roll Number
                    </label>
                    <input
                      type="text"
                      required
                      value={usn}
                      onChange={(e) => setUsn(e.target.value)}
                      placeholder="e.g., 01FE25BCS184"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-[#0f4c81] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      College
                    </label>
                    <select
                      value={collegeId}
                      onChange={(e) => setCollegeId(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0f4c81] focus:outline-none"
                    >
                      {colleges.length > 0 ? (
                        colleges.map((c) => (
                          <option key={c.collegeId} value={c.collegeId}>
                            {c.name}
                          </option>
                        ))
                      ) : (
                        <option value={1}>KLE Technological University</option>
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Department / Branch
                    </label>
                    <input
                      type="text"
                      required
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0f4c81] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Semester
                    </label>
                    <select
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0f4c81] focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                College Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@kletech.ac.in"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0f4c81] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0f4c81] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#0f4c81] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0b3a63] disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>

        {/* Seeded Demo Accounts Sidebar */}
        <aside className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white md:col-span-2">
          <span className="inline-block rounded-full bg-teal-500/20 px-3 py-1 text-[11px] font-semibold text-teal-300">
            Seeded Demo Accounts
          </span>
          <h2 className="mt-3 text-lg font-bold">Quick Role Login</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Use these seeded accounts (password: <code className="text-teal-300">Password123!</code>
            ) after running <code className="text-teal-300">npm run db:init</code>.
          </p>

          <div className="mt-5 space-y-2.5">
            {[
              {
                label: 'Team Leader (Supreeth)',
                email: 'supreeth@kletech.ac.in',
                desc: 'Leads EduBridge Builders & BinaryTitans',
              },
              {
                label: 'Student (Vijay M H)',
                email: 'vijay@kletech.ac.in',
                desc: 'Frontend developer looking for hackathons',
              },
              {
                label: 'Student (Ananya)',
                email: 'ananya@kletech.ac.in',
                desc: 'UI/UX designer with pending join request',
              },
              {
                label: 'Cross-College (Rohan)',
                email: 'rohan@sdmcet.ac.in',
                desc: 'SDMCET ML student with team invitation',
              },
              {
                label: 'College Admin (Dr. Meera)',
                email: 'collegeadmin@kletech.ac.in',
                desc: 'Manages KLE Tech announcements & moderation',
              },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemoAccount(acc.email)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-800/70 p-3 text-left transition hover:border-teal-400 hover:bg-slate-800"
              >
                <div className="text-xs font-bold text-white">{acc.label}</div>
                <div className="text-[11px] text-teal-300">{acc.email}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{acc.desc}</div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

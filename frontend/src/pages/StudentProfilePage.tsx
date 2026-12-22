import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Flag, Mail, Plus, Save, Star, Trash2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import type { StudentProfile } from '../types';
import { apiRequest } from '../utils/api';
import { getAvailabilityBadgeClass } from '../utils/helpers';

interface FeedbackRow {
  feedbackId: number;
  rating: number;
  comment: string;
  createdAt: string;
  fromUserName: string;
  teamName: string;
}

export function StudentProfilePage() {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const isOwnProfile = !id || Number(id) === user?.userId;

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit form state
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState(4);
  const [availability, setAvailability] = useState<'Available' | 'Looking for Team' | 'Busy'>(
    'Available'
  );
  const [bio, setBio] = useState('');
  const [experience, setExperience] = useState('');
  const [interests, setInterests] = useState('');
  const [phone, setPhone] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [showContact, setShowContact] = useState(true);
  const [crossCollegeVisible, setCrossCollegeVisible] = useState(true);
  const [skills, setSkills] = useState<Array<{ skillName: string; proficiency: string }>>([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProf, setNewSkillProf] = useState('Intermediate');
  const [saveMessage, setSaveMessage] = useState('');
  const [error, setError] = useState('');

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  useEffect(() => {
    const targetId = isOwnProfile ? user?.userId : Number(id);
    if (!targetId) return;
    setLoading(true);
    apiRequest<{ student: StudentProfile; feedback: FeedbackRow[] }>(`/students/${targetId}`)
      .then((data) => {
        setProfile(data.student);
        setFeedback(data.feedback);
        if (isOwnProfile) {
          setName(data.student.name);
          setBranch(data.student.branch);
          setSemester(data.student.semester);
          setAvailability(data.student.availability);
          setBio(data.student.bio);
          setExperience(data.student.experience);
          setInterests(data.student.interests);
          setPhone(data.student.phone || '');
          setGithubUrl(data.student.githubUrl);
          setLinkedinUrl(data.student.linkedinUrl);
          setShowContact(data.student.showContactToTeammates);
          setCrossCollegeVisible(data.student.crossCollegeVisible);
          setSkills(
            data.student.skills.map((s) => ({
              skillName: s.skillName,
              proficiency: s.proficiency,
            }))
          );
        }
      })
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, [id, isOwnProfile, user?.userId]);

  const addSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.skillName.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkillName('');
      return;
    }
    setSkills((prev) => [...prev, { skillName: trimmed, proficiency: newSkillProf }]);
    setNewSkillName('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    setError('');
    try {
      const data = await apiRequest<{ user: StudentProfile }>('/students/me', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          branch,
          semester,
          availability,
          bio,
          experience,
          interests,
          phone,
          githubUrl,
          linkedinUrl,
          showContactToTeammates: showContact,
          crossCollegeVisible,
          skills,
        }),
      });
      setUser(data.user);
      setProfile(data.user);
      setSaveMessage('Profile and skills saved successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      await apiRequest('/feedback/report', {
        method: 'POST',
        body: JSON.stringify({
          reportedUserId: profile.userId,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      setReportMsg('Report submitted to administrators.');
      setTimeout(() => {
        setReportOpen(false);
        setReportMsg('');
        setReportReason('');
        setReportDetails('');
      }, 900);
    } catch {
      setReportMsg('Could not submit report.');
    }
  };

  if (loading) {
    return <div className="teamup-container py-12 text-center text-sm text-slate-500">Loading profile...</div>;
  }

  if (!profile) {
    return <div className="teamup-container py-12 text-center text-sm text-slate-500">Profile not found.</div>;
  }

  return (
    <div className="teamup-container py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">{profile.name}</h1>
              <p className="text-sm text-slate-600">
                {profile.usn} • {profile.collegeName} • {profile.branch} (Sem {profile.semester})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${getAvailabilityBadgeClass(
                  profile.availability
                )}`}
              >
                {profile.availability}
              </span>
              {!isOwnProfile && (
                <>
                  <Link
                    to={`/messages?peer=${profile.userId}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0b3a63]"
                  >
                    <Mail className="h-3.5 w-3.5" /> Message
                  </Link>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Report user"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {!isOwnProfile ? (
            <div className="mt-6 space-y-5">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Bio</h2>
                <p className="mt-1 text-sm text-slate-700">{profile.bio || 'No bio added yet.'}</p>
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Experience &amp; Projects
                </h2>
                <p className="mt-1 text-sm text-slate-700">
                  {profile.experience || 'No prior experience listed.'}
                </p>
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Interests
                </h2>
                <p className="mt-1 text-sm text-slate-700">{profile.interests || '—'}</p>
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Skills
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profile.skills.map((s) => (
                    <span
                      key={s.skillId}
                      className="rounded-xl bg-sky-50 px-3 py-1 text-xs font-semibold text-[#0f4c81]"
                    >
                      {s.skillName} • {s.proficiency}
                    </span>
                  ))}
                </div>
              </div>
              {(profile.email || profile.phone) && (
                <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Teammate Contact Info</p>
                  {profile.email && <p className="mt-1">Email: {profile.email}</p>}
                  {profile.phone && <p>Phone: {profile.phone}</p>}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
              {saveMessage && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
                  {saveMessage}
                </div>
              )}
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Availability
                  </label>
                  <select
                    value={availability}
                    onChange={(e) =>
                      setAvailability(e.target.value as StudentProfile['availability'])
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Looking for Team">Looking for Team</option>
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Department / Branch
                  </label>
                  <input
                    type="text"
                    required
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Interests (comma-separated)
                </label>
                <input
                  type="text"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="Hackathons, AI/ML, Cricket, UI/UX"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Experience &amp; Achievements
                </label>
                <textarea
                  rows={2}
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {/* Skills Manager */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="mb-2 block text-xs font-bold uppercase text-slate-700">
                  Skills &amp; Proficiency
                </label>
                <div className="mb-3 flex flex-wrap gap-2">
                  {skills.map((s, idx) => (
                    <span
                      key={s.skillName}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1 text-xs font-semibold text-[#0f4c81]"
                    >
                      {s.skillName} ({s.proficiency})
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                        }
                        className="text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${s.skillName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="Add skill (e.g., React, Figma, Cricket)"
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <select
                    value={newSkillProf}
                    onChange={(e) => setNewSkillProf(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                  <button
                    type="button"
                    onClick={addSkill}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">GitHub URL</label>
                  <input
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">LinkedIn URL</label>
                  <input
                    type="text"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showContact}
                    onChange={(e) => setShowContact(e.target.checked)}
                  />
                  Share email/phone only with active teammates
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={crossCollegeVisible}
                    onChange={(e) => setCrossCollegeVisible(e.target.checked)}
                  />
                  Allow students from partner colleges to discover my profile
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f4c81] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a63]"
              >
                <Save className="h-4 w-4" /> Save Profile
              </button>
            </form>
          )}
        </div>

        {/* Collaboration Feedback */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Collaboration Feedback</h2>
          {feedback.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No collaboration reviews yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {feedback.map((fb) => (
                <div key={fb.feedbackId} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      {fb.fromUserName} <span className="font-normal text-slate-500">• {fb.teamName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      {fb.rating}/5
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700">{fb.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report User Behavior">
        <form onSubmit={handleReportSubmit} className="space-y-3">
          {reportMsg && (
            <div className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-[#0f4c81]">{reportMsg}</div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Reason</label>
            <input
              type="text"
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="e.g., Spam or inappropriate conduct"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Details</label>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Submit Report
          </button>
        </form>
      </Modal>
    </div>
  );
}

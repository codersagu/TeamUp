// JavaScript utility helpers (used alongside TypeScript modules)

export function formatDisplayDate(dateStr) {
  if (!dateStr) return 'TBD';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function getCategoryBadgeClass(category) {
  switch (category) {
    case 'Hackathon':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Coding':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Sports':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Cultural':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Project':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getAvailabilityBadgeClass(availability) {
  switch (availability) {
    case 'Looking for Team':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Available':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Busy':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function getMatchScoreColor(score) {
  if (score >= 75) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
  if (score >= 45) return 'text-sky-700 bg-sky-50 border-sky-200';
  return 'text-slate-700 bg-slate-100 border-slate-200';
}

export interface CandidateProfile {
  userId: number;
  name: string;
  usn: string;
  collegeId: number;
  collegeName: string;
  branch: string;
  semester: number;
  bio: string;
  experience: string;
  interests: string;
  availability: 'Available' | 'Looking for Team' | 'Busy';
  skills: Array<{ skillId: number; skillName: string; category: string; proficiency: string }>;
}

export interface MatchContext {
  targetSkills: string[];
  targetInterests: string[];
  requesterCollegeId: number;
}

export interface ScoredCandidate extends CandidateProfile {
  matchScore: number;
  matchReasons: string[];
  matchedSkills: string[];
}

function normalizeList(items: string[]): string[] {
  return items
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0);
}

export function splitInterests(interests: string | null | undefined): string[] {
  if (!interests) return [];
  return interests
    .split(/[,;|]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Computes an explainable compatibility score (0-100) and plain-English match reasons
 * based on overlapping skills, shared interests, availability, and college community.
 */
export function scoreCandidate(
  candidate: CandidateProfile,
  context: MatchContext
): ScoredCandidate {
  const targetSkillSet = new Set(normalizeList(context.targetSkills));
  const targetInterestSet = new Set(normalizeList(context.targetInterests));

  const candidateSkillNames = candidate.skills.map((s) => s.skillName);
  const matchedSkills = candidateSkillNames.filter((name) =>
    targetSkillSet.has(name.toLowerCase())
  );

  const candidateInterests = splitInterests(candidate.interests);
  const matchedInterests = candidateInterests.filter((interest) =>
    targetInterestSet.has(interest.toLowerCase())
  );

  let score = 0;
  const reasons: string[] = [];

  if (targetSkillSet.size > 0) {
    const skillRatio = matchedSkills.length / targetSkillSet.size;
    const skillPoints = Math.round(Math.min(55, skillRatio * 55));
    score += skillPoints;
    if (matchedSkills.length > 0) {
      reasons.push(`Matches ${matchedSkills.length} skill(s): ${matchedSkills.join(', ')}`);
    }
  } else if (candidate.skills.length > 0) {
    score += 20;
    reasons.push(`Lists ${candidate.skills.length} skill(s)`);
  }

  if (targetInterestSet.size > 0 && matchedInterests.length > 0) {
    const interestRatio = matchedInterests.length / targetInterestSet.size;
    score += Math.round(Math.min(25, interestRatio * 25));
    reasons.push(`Shared interests: ${matchedInterests.join(', ')}`);
  }

  if (candidate.availability === 'Looking for Team') {
    score += 12;
    reasons.push('Actively looking for a team');
  } else if (candidate.availability === 'Available') {
    score += 8;
    reasons.push('Currently available');
  }

  if (candidate.collegeId === context.requesterCollegeId) {
    score += 8;
    reasons.push(`Same campus (${candidate.collegeName})`);
  } else {
    score += 3;
    reasons.push(`Cross-college collaborator (${candidate.collegeName})`);
  }

  const clampedScore = Math.max(0, Math.min(100, score));
  if (reasons.length === 0) {
    reasons.push('Active student profile in community');
  }

  return {
    ...candidate,
    matchScore: clampedScore,
    matchReasons: reasons,
    matchedSkills,
  };
}

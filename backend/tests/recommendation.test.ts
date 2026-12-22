import { describe, expect, it } from 'vitest';
import { scoreCandidate, type CandidateProfile } from '../src/services/recommendationService.js';

describe('recommendationService.scoreCandidate', () => {
  const baseCandidate: CandidateProfile = {
    userId: 2,
    name: 'Vijay M H',
    usn: '01FE25BCS159',
    collegeId: 1,
    collegeName: 'KLE Technological University',
    branch: 'CSE',
    semester: 4,
    bio: 'Frontend developer',
    experience: 'React portals',
    interests: 'Hackathons, UI/UX',
    availability: 'Looking for Team',
    skills: [
      { skillId: 1, skillName: 'React', category: 'Technical', proficiency: 'Advanced' },
      { skillId: 2, skillName: 'TypeScript', category: 'Technical', proficiency: 'Intermediate' },
    ],
  };

  it('gives higher score and clear match reasons for overlapping skills, interests, and same campus', () => {
    const result = scoreCandidate(baseCandidate, {
      targetSkills: ['React', 'TypeScript'],
      targetInterests: ['Hackathons'],
      requesterCollegeId: 1,
    });

    expect(result.matchScore).toBe(100);
    expect(result.matchedSkills).toEqual(['React', 'TypeScript']);
    expect(result.matchReasons.some((r) => r.includes('Matches 2 skill(s): React, TypeScript'))).toBe(
      true
    );
    expect(result.matchReasons.some((r) => r.includes('Shared interests: Hackathons'))).toBe(true);
    expect(result.matchReasons.some((r) => r.includes('Actively looking for a team'))).toBe(true);
  });

  it('scores cross-college non-matching candidate lower while explaining reason', () => {
    const result = scoreCandidate(
      {
        ...baseCandidate,
        collegeId: 2,
        collegeName: 'SDMCET',
        availability: 'Busy',
        interests: 'Cricket',
        skills: [{ skillId: 5, skillName: 'Python', category: 'Technical', proficiency: 'Beginner' }],
      },
      {
        targetSkills: ['Figma'],
        targetInterests: ['Hackathons'],
        requesterCollegeId: 1,
      }
    );

    expect(result.matchScore).toBe(3);
    expect(result.matchedSkills).toEqual([]);
    expect(result.matchReasons.some((r) => r.includes('Cross-college collaborator'))).toBe(true);
  });
});

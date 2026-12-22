import type { RowDataPacket } from 'mysql2/promise';
import type { DbPool } from '../config/db.js';
import type { CandidateProfile } from './recommendationService.js';

export interface StudentRow extends RowDataPacket {
  user_id: number;
  name: string;
  email: string;
  usn: string;
  role: string;
  college_id: number;
  college_name: string;
  college_short_name: string;
  account_status: string;
  branch: string;
  semester: number;
  bio: string | null;
  experience: string | null;
  interests: string | null;
  availability: 'Available' | 'Looking for Team' | 'Busy';
  phone: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  show_contact_to_teammates: number;
  cross_college_visible: number;
}

export interface StudentSkillRow extends RowDataPacket {
  user_id: number;
  skill_id: number;
  skill_name: string;
  category: string;
  proficiency: string;
}

export async function loadSkillsByUserIds(
  db: DbPool,
  userIds: number[]
): Promise<Map<number, CandidateProfile['skills']>> {
  const map = new Map<number, CandidateProfile['skills']>();
  if (userIds.length === 0) return map;

  const placeholders = userIds.map(() => '?').join(', ');
  const [rows] = await db.query<StudentSkillRow[]>(
    `SELECT ss.user_id, s.skill_id, s.skill_name, s.category, ss.proficiency
     FROM student_skills ss
     JOIN skills s ON s.skill_id = ss.skill_id
     WHERE ss.user_id IN (${placeholders})
     ORDER BY s.skill_name ASC`,
    userIds
  );

  for (const row of rows) {
    const existing = map.get(row.user_id) ?? [];
    existing.push({
      skillId: row.skill_id,
      skillName: row.skill_name,
      category: row.category,
      proficiency: row.proficiency,
    });
    map.set(row.user_id, existing);
  }
  return map;
}

export function mapStudentRow(
  row: StudentRow,
  skills: CandidateProfile['skills'],
  includeContact: boolean
): CandidateProfile & {
  email?: string;
  phone?: string;
  githubUrl: string;
  linkedinUrl: string;
  role: string;
  collegeShortName: string;
  showContactToTeammates: boolean;
  crossCollegeVisible: boolean;
} {
  return {
    userId: row.user_id,
    name: row.name,
    usn: row.usn,
    role: row.role,
    collegeId: row.college_id,
    collegeName: row.college_name,
    collegeShortName: row.college_short_name,
    branch: row.branch,
    semester: row.semester,
    bio: row.bio ?? '',
    experience: row.experience ?? '',
    interests: row.interests ?? '',
    availability: row.availability,
    githubUrl: row.github_url ?? '',
    linkedinUrl: row.linkedin_url ?? '',
    showContactToTeammates: Boolean(row.show_contact_to_teammates),
    crossCollegeVisible: Boolean(row.cross_college_visible),
    ...(includeContact ? { email: row.email, phone: row.phone ?? '' } : {}),
    skills,
  };
}

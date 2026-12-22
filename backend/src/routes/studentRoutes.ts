import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, type DbPool } from '../config/db.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  asyncHandler,
  HttpError,
  parsePositiveInt,
  requireNonEmptyString,
} from '../middleware/validate.js';
import { scoreCandidate, splitInterests } from '../services/recommendationService.js';
import {
  loadSkillsByUserIds,
  mapStudentRow,
  type StudentRow,
} from '../services/studentQueryService.js';

const VALID_AVAILABILITY = new Set(['Available', 'Looking for Team', 'Busy']);
const VALID_PROFICIENCY = new Set(['Beginner', 'Intermediate', 'Advanced']);

export function createStudentRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/skills',
    asyncHandler(async (_req, res) => {
      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT skill_id AS skillId, skill_name AS skillName, category
         FROM skills
         ORDER BY category ASC, skill_name ASC`
      );
      res.json({ skills: rows });
    })
  );

  router.get(
    '/',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const currentUser = req.user!;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const skill = typeof req.query.skill === 'string' ? req.query.skill.trim() : '';
      const interest = typeof req.query.interest === 'string' ? req.query.interest.trim() : '';
      const branch = typeof req.query.branch === 'string' ? req.query.branch.trim() : '';
      const semester = req.query.semester ? Number(req.query.semester) : null;
      const availability = typeof req.query.availability === 'string' ? req.query.availability.trim() : '';
      const crossCollege = req.query.crossCollege !== 'false';

      const conditions: string[] = ["u.account_status = 'active'"];
      const params: unknown[] = [];

      if (!crossCollege) {
        conditions.push('u.college_id = ?');
        params.push(currentUser.collegeId);
      } else {
        conditions.push('(u.college_id = ? OR (sp.cross_college_visible = 1 AND c.allow_cross_college = 1))');
        params.push(currentUser.collegeId);
      }

      if (q) {
        conditions.push('(u.name LIKE ? OR u.usn LIKE ? OR sp.bio LIKE ? OR sp.interests LIKE ?)');
        const like = `%${q}%`;
        params.push(like, like, like, like);
      }
      if (interest) {
        conditions.push('sp.interests LIKE ?');
        params.push(`%${interest}%`);
      }
      if (branch) {
        conditions.push('sp.branch LIKE ?');
        params.push(`%${branch}%`);
      }
      if (semester && Number.isInteger(semester)) {
        conditions.push('sp.semester = ?');
        params.push(semester);
      }
      if (availability && VALID_AVAILABILITY.has(availability)) {
        conditions.push('sp.availability = ?');
        params.push(availability);
      }
      if (skill) {
        conditions.push(
          `EXISTS (
            SELECT 1 FROM student_skills ss2
            JOIN skills s2 ON s2.skill_id = ss2.skill_id
            WHERE ss2.user_id = u.user_id AND s2.skill_name LIKE ?
          )`
        );
        params.push(`%${skill}%`);
      }

      const [rows] = await db.query<StudentRow[]>(
        `SELECT u.user_id, u.name, u.email, u.usn, u.role, u.college_id,
                c.name AS college_name, c.short_name AS college_short_name, u.account_status,
                sp.branch, sp.semester, sp.bio, sp.experience, sp.interests, sp.availability,
                sp.phone, sp.github_url, sp.linkedin_url, sp.show_contact_to_teammates, sp.cross_college_visible
         FROM users u
         JOIN colleges c ON c.college_id = u.college_id
         JOIN student_profiles sp ON sp.user_id = u.user_id
         WHERE ${conditions.join(' AND ')}
         ORDER BY CASE WHEN u.college_id = ? THEN 0 ELSE 1 END, u.name ASC`,
        [...params, currentUser.collegeId]
      );

      const userIds = rows.map((r) => r.user_id);
      const skillsMap = await loadSkillsByUserIds(db, userIds);

      const students = rows.map((row) =>
        mapStudentRow(
          row,
          skillsMap.get(row.user_id) ?? [],
          row.user_id === currentUser.userId
        )
      );

      res.json({ students });
    })
  );

  router.get(
    '/recommendations',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const currentUser = req.user!;
      const teamIdParam = req.query.teamId ? parsePositiveInt(req.query.teamId, 'teamId') : null;
      const skillsParam = typeof req.query.skills === 'string' ? req.query.skills : '';
      const interestsParam = typeof req.query.interests === 'string' ? req.query.interests : '';

      let targetSkills = skillsParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      let targetInterests = splitInterests(interestsParam);

      if (teamIdParam) {
        const [reqRows] = await db.query<RowDataPacket[]>(
          `SELECT skill_name FROM team_requirements WHERE team_id = ? AND status = 'open'`,
          [teamIdParam]
        );
        const teamSkills = reqRows.map((r) => String(r.skill_name));
        targetSkills = Array.from(new Set([...targetSkills, ...teamSkills]));
      }

      if (targetSkills.length === 0 && targetInterests.length === 0) {
        const [myProfile] = await db.query<RowDataPacket[]>(
          'SELECT interests FROM student_profiles WHERE user_id = ?',
          [currentUser.userId]
        );
        const mySkillsMap = await loadSkillsByUserIds(db, [currentUser.userId]);
        targetSkills = (mySkillsMap.get(currentUser.userId) ?? []).map((s) => s.skillName);
        targetInterests = splitInterests(myProfile[0]?.interests);
      }

      const [rows] = await db.query<StudentRow[]>(
        `SELECT u.user_id, u.name, u.email, u.usn, u.role, u.college_id,
                c.name AS college_name, c.short_name AS college_short_name, u.account_status,
                sp.branch, sp.semester, sp.bio, sp.experience, sp.interests, sp.availability,
                sp.phone, sp.github_url, sp.linkedin_url, sp.show_contact_to_teammates, sp.cross_college_visible
         FROM users u
         JOIN colleges c ON c.college_id = u.college_id
         JOIN student_profiles sp ON sp.user_id = u.user_id
         WHERE u.account_status = 'active'
           AND u.user_id <> ?
           AND (u.college_id = ? OR (sp.cross_college_visible = 1 AND c.allow_cross_college = 1))`,
        [currentUser.userId, currentUser.collegeId]
      );

      const skillsMap = await loadSkillsByUserIds(
        db,
        rows.map((r) => r.user_id)
      );

      const recommendations = rows
        .map((row) =>
          scoreCandidate(
            {
              userId: row.user_id,
              name: row.name,
              usn: row.usn,
              collegeId: row.college_id,
              collegeName: row.college_name,
              branch: row.branch,
              semester: row.semester,
              bio: row.bio ?? '',
              experience: row.experience ?? '',
              interests: row.interests ?? '',
              availability: row.availability,
              skills: skillsMap.get(row.user_id) ?? [],
            },
            {
              targetSkills,
              targetInterests,
              requesterCollegeId: currentUser.collegeId,
            }
          )
        )
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 12);

      res.json({
        criteria: { targetSkills, targetInterests },
        recommendations,
      });
    })
  );

  router.get(
    '/:id',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const targetUserId = parsePositiveInt(req.params.id, 'Student ID');
      const requesterId = req.user!.userId;

      const [rows] = await db.query<StudentRow[]>(
        `SELECT u.user_id, u.name, u.email, u.usn, u.role, u.college_id,
                c.name AS college_name, c.short_name AS college_short_name, u.account_status,
                sp.branch, sp.semester, sp.bio, sp.experience, sp.interests, sp.availability,
                sp.phone, sp.github_url, sp.linkedin_url, sp.show_contact_to_teammates, sp.cross_college_visible
         FROM users u
         JOIN colleges c ON c.college_id = u.college_id
         JOIN student_profiles sp ON sp.user_id = u.user_id
         WHERE u.user_id = ?`,
        [targetUserId]
      );

      if (rows.length === 0) {
        throw new HttpError(404, 'Student profile not found');
      }

      const row = rows[0];
      let sharesTeam = false;
      if (requesterId !== targetUserId && row.show_contact_to_teammates) {
        const [sharedRows] = await db.query<RowDataPacket[]>(
          `SELECT 1 FROM team_members tm1
           JOIN team_members tm2 ON tm1.team_id = tm2.team_id
           WHERE tm1.user_id = ? AND tm2.user_id = ? AND tm1.status = 'active' AND tm2.status = 'active'
           LIMIT 1`,
          [requesterId, targetUserId]
        );
        sharesTeam = sharedRows.length > 0;
      }

      const includeContact =
        requesterId === targetUserId ||
        req.user!.role === 'platform_admin' ||
        (sharesTeam && Boolean(row.show_contact_to_teammates));

      const skillsMap = await loadSkillsByUserIds(db, [targetUserId]);

      const [feedbackRows] = await db.query<RowDataPacket[]>(
        `SELECT f.feedback_id AS feedbackId, f.rating, f.comment, f.created_at AS createdAt,
                u.name AS fromUserName, t.team_name AS teamName
         FROM feedback f
         JOIN users u ON u.user_id = f.from_user_id
         JOIN teams t ON t.team_id = f.team_id
         WHERE f.to_user_id = ?
         ORDER BY f.created_at DESC`,
        [targetUserId]
      );

      res.json({
        student: mapStudentRow(row, skillsMap.get(targetUserId) ?? [], includeContact),
        feedback: feedbackRows,
      });
    })
  );

  router.put(
    '/me',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;
      const name = requireNonEmptyString(req.body.name, 'Name');
      const branch = requireNonEmptyString(req.body.branch, 'Branch / Department');
      const semester = Number(req.body.semester);
      if (!Number.isInteger(semester) || semester < 1 || semester > 10) {
        throw new HttpError(400, 'Semester must be between 1 and 10');
      }

      const availability = VALID_AVAILABILITY.has(req.body.availability)
        ? req.body.availability
        : 'Available';
      const bio = typeof req.body.bio === 'string' ? req.body.bio.trim() : '';
      const experience = typeof req.body.experience === 'string' ? req.body.experience.trim() : '';
      const interests = typeof req.body.interests === 'string' ? req.body.interests.trim() : '';
      const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
      const githubUrl = typeof req.body.githubUrl === 'string' ? req.body.githubUrl.trim() : '';
      const linkedinUrl = typeof req.body.linkedinUrl === 'string' ? req.body.linkedinUrl.trim() : '';
      const showContact = req.body.showContactToTeammates === false ? 0 : 1;
      const crossCollegeVisible = req.body.crossCollegeVisible === false ? 0 : 1;

      await db.query('UPDATE users SET name = ? WHERE user_id = ?', [name, userId]);
      await db.query(
        `UPDATE student_profiles
         SET branch = ?, semester = ?, bio = ?, experience = ?, interests = ?,
             availability = ?, phone = ?, github_url = ?, linkedin_url = ?,
             show_contact_to_teammates = ?, cross_college_visible = ?
         WHERE user_id = ?`,
        [
          branch,
          semester,
          bio,
          experience,
          interests,
          availability,
          phone,
          githubUrl,
          linkedinUrl,
          showContact,
          crossCollegeVisible,
          userId,
        ]
      );

      if (Array.isArray(req.body.skills)) {
        await db.query('DELETE FROM student_skills WHERE user_id = ?', [userId]);

        for (const item of req.body.skills) {
          const skillName =
            typeof item === 'string'
              ? item.trim()
              : typeof item?.skillName === 'string'
                ? item.skillName.trim()
                : '';
          if (!skillName) continue;

          const proficiency =
            typeof item === 'object' && VALID_PROFICIENCY.has(item.proficiency)
              ? item.proficiency
              : 'Intermediate';

          const [existingSkill] = await db.query<RowDataPacket[]>(
            'SELECT skill_id FROM skills WHERE LOWER(skill_name) = LOWER(?)',
            [skillName]
          );

          let skillId: number;
          if (existingSkill.length > 0) {
            skillId = existingSkill[0].skill_id;
          } else {
            const [created] = await db.query<ResultSetHeader>(
              "INSERT INTO skills (skill_name, category) VALUES (?, 'Technical')",
              [skillName]
            );
            skillId = created.insertId;
          }

          await db.query(
            `INSERT INTO student_skills (user_id, skill_id, proficiency)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE proficiency = VALUES(proficiency)`,
            [userId, skillId, proficiency]
          );
        }
      }

      const [updatedRows] = await db.query<StudentRow[]>(
        `SELECT u.user_id, u.name, u.email, u.usn, u.role, u.college_id,
                c.name AS college_name, c.short_name AS college_short_name, u.account_status,
                sp.branch, sp.semester, sp.bio, sp.experience, sp.interests, sp.availability,
                sp.phone, sp.github_url, sp.linkedin_url, sp.show_contact_to_teammates, sp.cross_college_visible
         FROM users u
         JOIN colleges c ON c.college_id = u.college_id
         JOIN student_profiles sp ON sp.user_id = u.user_id
         WHERE u.user_id = ?`,
        [userId]
      );
      const skillsMap = await loadSkillsByUserIds(db, [userId]);
      res.json({ user: mapStudentRow(updatedRows[0], skillsMap.get(userId) ?? [], true) });
    })
  );

  return router;
}

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, type DbPool } from '../config/db.js';
import {
  authenticate,
  signAuthToken,
  type AuthenticatedRequest,
  type UserRole,
} from '../middleware/auth.js';
import {
  asyncHandler,
  HttpError,
  parsePositiveInt,
  requireNonEmptyString,
} from '../middleware/validate.js';
import { loadSkillsByUserIds, mapStudentRow, type StudentRow } from '../services/studentQueryService.js';

interface UserAuthRow extends RowDataPacket {
  user_id: number;
  name: string;
  email: string;
  password_hash: string;
  usn: string;
  role: UserRole;
  college_id: number;
  account_status: string;
}

export function createAuthRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/colleges',
    asyncHandler(async (_req, res) => {
      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT college_id AS collegeId, name, short_name AS shortName, email_domain AS emailDomain,
                city, description, allow_cross_college AS allowCrossCollege
         FROM colleges
         ORDER BY name ASC`
      );
      res.json({ colleges: rows });
    })
  );

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const name = requireNonEmptyString(req.body.name, 'Name');
      const email = requireNonEmptyString(req.body.email, 'Email').toLowerCase();
      const password = requireNonEmptyString(req.body.password, 'Password');
      const usn = requireNonEmptyString(req.body.usn, 'USN / Roll Number').toUpperCase();
      const collegeId = parsePositiveInt(req.body.collegeId, 'College');
      const branch =
        typeof req.body.branch === 'string' && req.body.branch.trim()
          ? req.body.branch.trim()
          : 'Computer Science & Engineering';
      const semester = Number(req.body.semester) >= 1 && Number(req.body.semester) <= 10
        ? Number(req.body.semester)
        : 4;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, 'Please enter a valid email address');
      }
      if (password.length < 6) {
        throw new HttpError(400, 'Password must be at least 6 characters long');
      }

      const [colleges] = await db.query<RowDataPacket[]>(
        'SELECT college_id FROM colleges WHERE college_id = ?',
        [collegeId]
      );
      if (colleges.length === 0) {
        throw new HttpError(400, 'Selected college does not exist');
      }

      const [existing] = await db.query<RowDataPacket[]>(
        'SELECT user_id, email, usn FROM users WHERE email = ? OR usn = ?',
        [email, usn]
      );
      if (existing.length > 0) {
        throw new HttpError(409, 'An account with this email or USN already exists');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const [userRes] = await db.query<ResultSetHeader>(
        `INSERT INTO users (name, email, password_hash, usn, role, college_id, account_status)
         VALUES (?, ?, ?, ?, 'student', ?, 'active')`,
        [name, email, passwordHash, usn, collegeId]
      );
      const userId = userRes.insertId;

      await db.query(
        `INSERT INTO student_profiles (user_id, branch, semester, availability)
         VALUES (?, ?, ?, 'Looking for Team')`,
        [userId, branch, semester]
      );

      const token = signAuthToken({
        userId,
        email,
        name,
        role: 'student',
        collegeId,
      });

      const [profileRows] = await db.query<StudentRow[]>(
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

      res.status(201).json({
        token,
        user: mapStudentRow(profileRows[0], [], true),
      });
    })
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const email = requireNonEmptyString(req.body.email, 'Email').toLowerCase();
      const password = requireNonEmptyString(req.body.password, 'Password');

      const [rows] = await db.query<UserAuthRow[]>(
        `SELECT user_id, name, email, password_hash, usn, role, college_id, account_status
         FROM users
         WHERE email = ?`,
        [email]
      );

      if (rows.length === 0) {
        throw new HttpError(401, 'Invalid email or password');
      }

      const account = rows[0];
      if (account.account_status !== 'active') {
        throw new HttpError(403, `Account is ${account.account_status}. Contact an administrator.`);
      }

      const valid = await bcrypt.compare(password, account.password_hash);
      if (!valid) {
        throw new HttpError(401, 'Invalid email or password');
      }

      const token = signAuthToken({
        userId: account.user_id,
        email: account.email,
        name: account.name,
        role: account.role,
        collegeId: account.college_id,
      });

      const [profileRows] = await db.query<StudentRow[]>(
        `SELECT u.user_id, u.name, u.email, u.usn, u.role, u.college_id,
                c.name AS college_name, c.short_name AS college_short_name, u.account_status,
                sp.branch, sp.semester, sp.bio, sp.experience, sp.interests, sp.availability,
                sp.phone, sp.github_url, sp.linkedin_url, sp.show_contact_to_teammates, sp.cross_college_visible
         FROM users u
         JOIN colleges c ON c.college_id = u.college_id
         LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
         WHERE u.user_id = ?`,
        [account.user_id]
      );

      const skillsMap = await loadSkillsByUserIds(db, [account.user_id]);
      res.json({
        token,
        user: mapStudentRow(profileRows[0], skillsMap.get(account.user_id) ?? [], true),
      });
    })
  );

  router.get(
    '/me',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;
      const [rows] = await db.query<StudentRow[]>(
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
      if (rows.length === 0) {
        throw new HttpError(404, 'User profile not found');
      }
      const skillsMap = await loadSkillsByUserIds(db, [userId]);
      res.json({ user: mapStudentRow(rows[0], skillsMap.get(userId) ?? [], true) });
    })
  );

  return router;
}

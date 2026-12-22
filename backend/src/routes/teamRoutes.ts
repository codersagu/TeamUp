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
import { createNotification } from '../services/notificationService.js';

export function createTeamRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const eventId = req.query.eventId ? Number(req.query.eventId) : null;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const skill = typeof req.query.skill === 'string' ? req.query.skill.trim() : '';
      const hasVacancy = req.query.hasVacancy === 'true';

      const conditions: string[] = ['1=1'];
      const params: unknown[] = [];

      if (eventId && Number.isInteger(eventId)) {
        conditions.push('t.event_id = ?');
        params.push(eventId);
      }
      if (q) {
        conditions.push('(t.team_name LIKE ? OR t.description LIKE ? OR e.title LIKE ?)');
        const like = `%${q}%`;
        params.push(like, like, like);
      }
      if (skill) {
        conditions.push(
          `EXISTS (
            SELECT 1 FROM team_requirements tr2
            WHERE tr2.team_id = t.team_id AND tr2.status = 'open'
              AND (tr2.skill_name LIKE ? OR tr2.role_title LIKE ?)
          )`
        );
        params.push(`%${skill}%`, `%${skill}%`);
      }
      if (hasVacancy) {
        conditions.push(
          `EXISTS (
            SELECT 1 FROM team_requirements tr3
            WHERE tr3.team_id = t.team_id AND tr3.status = 'open' AND tr3.slots_filled < tr3.slots_needed
          )`
        );
      }

      const [teams] = await db.query<RowDataPacket[]>(
        `SELECT t.team_id AS teamId, t.team_name AS teamName, t.description,
                t.event_id AS eventId, e.title AS eventTitle, e.category AS eventCategory,
                DATE_FORMAT(e.event_date, '%Y-%m-%d') AS eventDate,
                t.leader_id AS leaderId, u.name AS leaderName,
                t.college_id AS collegeId, c.short_name AS collegeShortName,
                t.max_members AS maxMembers, t.status, t.created_at AS createdAt,
                COUNT(DISTINCT CASE WHEN tm.status = 'active' THEN tm.user_id END) AS currentMembers
         FROM teams t
         JOIN events e ON e.event_id = t.event_id
         JOIN users u ON u.user_id = t.leader_id
         JOIN colleges c ON c.college_id = t.college_id
         LEFT JOIN team_members tm ON tm.team_id = t.team_id
         WHERE ${conditions.join(' AND ')}
         GROUP BY t.team_id
         ORDER BY t.created_at DESC`,
        params
      );

      const teamIds = teams.map((t) => Number(t.teamId));
      const reqMap = new Map<number, RowDataPacket[]>();
      if (teamIds.length > 0) {
        const placeholders = teamIds.map(() => '?').join(', ');
        const [reqRows] = await db.query<RowDataPacket[]>(
          `SELECT req_id AS reqId, team_id AS teamId, role_title AS roleTitle,
                  skill_name AS skillName, slots_needed AS slotsNeeded,
                  slots_filled AS slotsFilled, is_replacement AS isReplacement, status
           FROM team_requirements
           WHERE team_id IN (${placeholders})
           ORDER BY status ASC, req_id ASC`,
          teamIds
        );
        for (const r of reqRows) {
          const list = reqMap.get(Number(r.teamId)) ?? [];
          list.push(r);
          reqMap.set(Number(r.teamId), list);
        }
      }

      res.json({
        teams: teams.map((t) => ({
          ...t,
          requirements: reqMap.get(Number(t.teamId)) ?? [],
        })),
      });
    })
  );

  router.get(
    '/my/overview',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;

      const [myTeams] = await db.query<RowDataPacket[]>(
        `SELECT t.team_id AS teamId, t.team_name AS teamName, t.description, t.status,
                t.leader_id AS leaderId, t.max_members AS maxMembers,
                tm.member_role AS myRole, e.event_id AS eventId, e.title AS eventTitle,
                e.category AS eventCategory, DATE_FORMAT(e.event_date, '%Y-%m-%d') AS eventDate
         FROM team_members tm
         JOIN teams t ON t.team_id = tm.team_id
         JOIN events e ON e.event_id = t.event_id
         WHERE tm.user_id = ? AND tm.status = 'active'
         ORDER BY e.event_date ASC`,
        [userId]
      );

      const [outgoingApplications] = await db.query<RowDataPacket[]>(
        `SELECT a.application_id AS applicationId, a.team_id AS teamId, t.team_name AS teamName,
                e.title AS eventTitle, a.application_type AS applicationType, a.message,
                a.status, a.applied_on AS appliedOn, tr.role_title AS roleTitle
         FROM applications a
         JOIN teams t ON t.team_id = a.team_id
         JOIN events e ON e.event_id = t.event_id
         LEFT JOIN team_requirements tr ON tr.req_id = a.req_id
         WHERE a.user_id = ?
         ORDER BY a.applied_on DESC`,
        [userId]
      );

      const [leaderInbox] = await db.query<RowDataPacket[]>(
        `SELECT a.application_id AS applicationId, a.team_id AS teamId, t.team_name AS teamName,
                a.user_id AS applicantId, u.name AS applicantName, u.usn AS applicantUsn,
                sp.branch AS applicantBranch, sp.semester AS applicantSemester,
                a.application_type AS applicationType, a.message, a.status,
                a.applied_on AS appliedOn, tr.role_title AS roleTitle
         FROM applications a
         JOIN teams t ON t.team_id = a.team_id
         JOIN users u ON u.user_id = a.user_id
         LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
         LEFT JOIN team_requirements tr ON tr.req_id = a.req_id
         WHERE t.leader_id = ? AND a.application_type = 'join_request'
         ORDER BY CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END, a.applied_on DESC`,
        [userId]
      );

      res.json({
        myTeams,
        outgoingApplications,
        leaderInbox,
      });
    })
  );

  router.get(
    '/:id',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.id, 'Team ID');
      const currentUser = req.user!;

      const [teams] = await db.query<RowDataPacket[]>(
        `SELECT t.team_id AS teamId, t.team_name AS teamName, t.description,
                t.event_id AS eventId, e.title AS eventTitle, e.category AS eventCategory,
                DATE_FORMAT(e.event_date, '%Y-%m-%d') AS eventDate, e.venue AS eventVenue,
                t.leader_id AS leaderId, u.name AS leaderName,
                t.college_id AS collegeId, c.name AS collegeName,
                t.max_members AS maxMembers, t.status, t.created_at AS createdAt
         FROM teams t
         JOIN events e ON e.event_id = t.event_id
         JOIN users u ON u.user_id = t.leader_id
         JOIN colleges c ON c.college_id = t.college_id
         WHERE t.team_id = ?`,
        [teamId]
      );

      if (teams.length === 0) {
        throw new HttpError(404, 'Team not found');
      }
      const team = teams[0];

      const [members] = await db.query<RowDataPacket[]>(
        `SELECT tm.membership_id AS membershipId, tm.user_id AS userId, u.name, u.usn,
                tm.member_role AS memberRole, tm.joined_on AS joinedOn,
                sp.branch, sp.semester, sp.availability
         FROM team_members tm
         JOIN users u ON u.user_id = tm.user_id
         LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
         WHERE tm.team_id = ? AND tm.status = 'active'
         ORDER BY CASE WHEN tm.user_id = ? THEN 0 ELSE 1 END, tm.joined_on ASC`,
        [teamId, team.leaderId]
      );

      const [requirements] = await db.query<RowDataPacket[]>(
        `SELECT req_id AS reqId, role_title AS roleTitle, skill_name AS skillName,
                slots_needed AS slotsNeeded, slots_filled AS slotsFilled,
                is_replacement AS isReplacement, status
         FROM team_requirements
         WHERE team_id = ?
         ORDER BY status ASC, req_id ASC`,
        [teamId]
      );

      const isLeader =
        Number(team.leaderId) === currentUser.userId || currentUser.role === 'platform_admin';

      let applications: RowDataPacket[] = [];
      if (isLeader) {
        const [appRows] = await db.query<RowDataPacket[]>(
          `SELECT a.application_id AS applicationId, a.user_id AS userId, u.name, u.usn,
                  sp.branch, sp.semester, a.req_id AS reqId, tr.role_title AS roleTitle,
                  a.application_type AS applicationType, a.message, a.status, a.applied_on AS appliedOn
           FROM applications a
           JOIN users u ON u.user_id = a.user_id
           LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
           LEFT JOIN team_requirements tr ON tr.req_id = a.req_id
           WHERE a.team_id = ?
           ORDER BY CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END, a.applied_on DESC`,
          [teamId]
        );
        applications = appRows;
      } else {
        const [myAppRows] = await db.query<RowDataPacket[]>(
          `SELECT a.application_id AS applicationId, a.user_id AS userId,
                  a.req_id AS reqId, tr.role_title AS roleTitle,
                  a.application_type AS applicationType, a.message, a.status, a.applied_on AS appliedOn
           FROM applications a
           LEFT JOIN team_requirements tr ON tr.req_id = a.req_id
           WHERE a.team_id = ? AND a.user_id = ?
           ORDER BY a.applied_on DESC`,
          [teamId, currentUser.userId]
        );
        applications = myAppRows;
      }

      const isMember = members.some((m) => Number(m.userId) === currentUser.userId);

      res.json({
        team,
        members,
        requirements,
        applications,
        permissions: { isLeader, isMember },
      });
    })
  );

  router.post(
    '/',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const currentUser = req.user!;
      const teamName = requireNonEmptyString(req.body.teamName, 'Team name');
      const eventId = parsePositiveInt(req.body.eventId, 'Event');
      const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
      const leaderRole =
        typeof req.body.leaderRole === 'string' && req.body.leaderRole.trim()
          ? req.body.leaderRole.trim()
          : 'Team Leader';

      const [events] = await db.query<RowDataPacket[]>(
        'SELECT event_id, title, max_team_size FROM events WHERE event_id = ?',
        [eventId]
      );
      if (events.length === 0) {
        throw new HttpError(404, 'Selected event does not exist');
      }

      const maxMembers = Math.min(
        Math.max(2, Number(req.body.maxMembers) || Number(events[0].max_team_size) || 4),
        12
      );

      const [teamRes] = await db.query<ResultSetHeader>(
        `INSERT INTO teams (team_name, description, event_id, leader_id, college_id, max_members, status)
         VALUES (?, ?, ?, ?, ?, ?, 'recruiting')`,
        [teamName, description, eventId, currentUser.userId, currentUser.collegeId, maxMembers]
      );
      const teamId = teamRes.insertId;

      await db.query(
        `INSERT INTO team_members (team_id, user_id, member_role, status)
         VALUES (?, ?, ?, 'active')`,
        [teamId, currentUser.userId, leaderRole]
      );

      if (currentUser.role === 'student') {
        await db.query("UPDATE users SET role = 'team_leader' WHERE user_id = ?", [
          currentUser.userId,
        ]);
      }

      const requirements = Array.isArray(req.body.requirements) ? req.body.requirements : [];
      for (const reqItem of requirements) {
        const roleTitle = typeof reqItem?.roleTitle === 'string' ? reqItem.roleTitle.trim() : '';
        const skillName = typeof reqItem?.skillName === 'string' ? reqItem.skillName.trim() : '';
        const slotsNeeded = Math.max(1, Number(reqItem?.slotsNeeded) || 1);
        if (!roleTitle || !skillName) continue;

        const [skillRow] = await db.query<RowDataPacket[]>(
          'SELECT skill_id FROM skills WHERE LOWER(skill_name) = LOWER(?)',
          [skillName]
        );
        const skillId = skillRow.length > 0 ? skillRow[0].skill_id : null;

        await db.query(
          `INSERT INTO team_requirements (team_id, role_title, skill_id, skill_name, slots_needed, is_replacement, status)
           VALUES (?, ?, ?, ?, ?, ?, 'open')`,
          [teamId, roleTitle, skillId, skillName, slotsNeeded, reqItem?.isReplacement ? 1 : 0]
        );
      }

      res.status(201).json({ teamId, message: 'Team created successfully' });
    })
  );

  router.post(
    '/:id/requirements',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.id, 'Team ID');
      const currentUser = req.user!;
      const roleTitle = requireNonEmptyString(req.body.roleTitle, 'Role title');
      const skillName = requireNonEmptyString(req.body.skillName, 'Required skill');
      const slotsNeeded = Math.max(1, Number(req.body.slotsNeeded) || 1);
      const isReplacement = Boolean(req.body.isReplacement);

      const [teams] = await db.query<RowDataPacket[]>(
        'SELECT leader_id FROM teams WHERE team_id = ?',
        [teamId]
      );
      if (teams.length === 0) {
        throw new HttpError(404, 'Team not found');
      }
      if (Number(teams[0].leader_id) !== currentUser.userId && currentUser.role !== 'platform_admin') {
        throw new HttpError(403, 'Only the team leader can post vacant positions');
      }

      const [skillRow] = await db.query<RowDataPacket[]>(
        'SELECT skill_id FROM skills WHERE LOWER(skill_name) = LOWER(?)',
        [skillName]
      );
      const skillId = skillRow.length > 0 ? skillRow[0].skill_id : null;

      const [insertRes] = await db.query<ResultSetHeader>(
        `INSERT INTO team_requirements (team_id, role_title, skill_id, skill_name, slots_needed, is_replacement, status)
         VALUES (?, ?, ?, ?, ?, ?, 'open')`,
        [teamId, roleTitle, skillId, skillName, slotsNeeded, isReplacement ? 1 : 0]
      );

      await db.query("UPDATE teams SET status = 'recruiting' WHERE team_id = ? AND status = 'full'", [
        teamId,
      ]);

      res.status(201).json({ reqId: insertRes.insertId, message: 'Vacant position posted' });
    })
  );

  router.post(
    '/:id/apply',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.id, 'Team ID');
      const userId = req.user!.userId;
      const reqId = req.body.reqId ? parsePositiveInt(req.body.reqId, 'Requirement ID') : null;
      const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

      const [teams] = await db.query<RowDataPacket[]>(
        'SELECT team_id, team_name, leader_id, status FROM teams WHERE team_id = ?',
        [teamId]
      );
      if (teams.length === 0) {
        throw new HttpError(404, 'Team not found');
      }
      if (teams[0].status === 'closed') {
        throw new HttpError(400, 'This team is closed for new applications');
      }

      const [existingMembers] = await db.query<RowDataPacket[]>(
        "SELECT membership_id FROM team_members WHERE team_id = ? AND user_id = ? AND status = 'active'",
        [teamId, userId]
      );
      if (existingMembers.length > 0) {
        throw new HttpError(409, 'You are already an active member of this team');
      }

      const [existingPending] = await db.query<RowDataPacket[]>(
        "SELECT application_id FROM applications WHERE team_id = ? AND user_id = ? AND status = 'pending'",
        [teamId, userId]
      );
      if (existingPending.length > 0) {
        throw new HttpError(409, 'You already have a pending request or invitation for this team');
      }

      const [insertRes] = await db.query<ResultSetHeader>(
        `INSERT INTO applications (team_id, user_id, req_id, application_type, message, status)
         VALUES (?, ?, ?, 'join_request', ?, 'pending')`,
        [teamId, userId, reqId, message]
      );

      await createNotification(db, {
        userId: Number(teams[0].leader_id),
        type: 'join_request',
        title: `New join request for ${teams[0].team_name}`,
        body: `${req.user!.name} requested to join your team.`,
        link: `/teams/${teamId}`,
      });

      res.status(201).json({
        applicationId: insertRes.insertId,
        message: 'Join request submitted successfully',
      });
    })
  );

  router.post(
    '/:id/invite',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.id, 'Team ID');
      const targetUserId = parsePositiveInt(req.body.userId, 'Student ID');
      const reqId = req.body.reqId ? parsePositiveInt(req.body.reqId, 'Requirement ID') : null;
      const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

      const [teams] = await db.query<RowDataPacket[]>(
        'SELECT team_id, team_name, leader_id FROM teams WHERE team_id = ?',
        [teamId]
      );
      if (teams.length === 0) {
        throw new HttpError(404, 'Team not found');
      }
      if (Number(teams[0].leader_id) !== req.user!.userId && req.user!.role !== 'platform_admin') {
        throw new HttpError(403, 'Only the team leader can invite students');
      }

      const [existingMember] = await db.query<RowDataPacket[]>(
        "SELECT membership_id FROM team_members WHERE team_id = ? AND user_id = ? AND status = 'active'",
        [teamId, targetUserId]
      );
      if (existingMember.length > 0) {
        throw new HttpError(409, 'Student is already an active member of this team');
      }

      const [existingPending] = await db.query<RowDataPacket[]>(
        "SELECT application_id FROM applications WHERE team_id = ? AND user_id = ? AND status = 'pending'",
        [teamId, targetUserId]
      );
      if (existingPending.length > 0) {
        throw new HttpError(409, 'A pending invitation or request already exists for this student');
      }

      const [insertRes] = await db.query<ResultSetHeader>(
        `INSERT INTO applications (team_id, user_id, req_id, application_type, message, status)
         VALUES (?, ?, ?, 'invitation', ?, 'pending')`,
        [teamId, targetUserId, reqId, message || 'We would love to have you on our team!']
      );

      await createNotification(db, {
        userId: targetUserId,
        type: 'team_invitation',
        title: `Invitation to join ${teams[0].team_name}`,
        body: `${req.user!.name} invited you to collaborate.`,
        link: `/teams/${teamId}`,
      });

      res.status(201).json({
        applicationId: insertRes.insertId,
        message: 'Invitation sent successfully',
      });
    })
  );

  router.patch(
    '/applications/:applicationId',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const applicationId = parsePositiveInt(req.params.applicationId, 'Application ID');
      const decision = req.body.decision;
      if (decision !== 'accepted' && decision !== 'rejected') {
        throw new HttpError(400, "Decision must be 'accepted' or 'rejected'");
      }

      const [apps] = await db.query<RowDataPacket[]>(
        `SELECT a.application_id, a.team_id, a.user_id, a.req_id, a.application_type, a.status,
                t.leader_id, t.team_name, t.max_members
         FROM applications a
         JOIN teams t ON t.team_id = a.team_id
         WHERE a.application_id = ?`,
        [applicationId]
      );

      if (apps.length === 0) {
        throw new HttpError(404, 'Application not found');
      }
      const appRow = apps[0];
      if (appRow.status !== 'pending') {
        throw new HttpError(409, `Application has already been ${appRow.status}`);
      }

      const currentUser = req.user!;
      if (appRow.application_type === 'join_request') {
        if (
          Number(appRow.leader_id) !== currentUser.userId &&
          currentUser.role !== 'platform_admin'
        ) {
          throw new HttpError(403, 'Only the team leader can accept or reject join requests');
        }
      } else if (
        Number(appRow.user_id) !== currentUser.userId &&
        currentUser.role !== 'platform_admin'
      ) {
        throw new HttpError(403, 'Only the invited student can respond to this invitation');
      }

      if (decision === 'accepted') {
        const [countRows] = await db.query<RowDataPacket[]>(
          "SELECT COUNT(*) AS cnt FROM team_members WHERE team_id = ? AND status = 'active'",
          [appRow.team_id]
        );
        const activeCount = Number(countRows[0]?.cnt ?? 0);
        if (activeCount >= Number(appRow.max_members)) {
          throw new HttpError(409, 'Team has already reached maximum member capacity');
        }

        let roleName = 'Member';
        if (appRow.req_id) {
          const [reqRows] = await db.query<RowDataPacket[]>(
            'SELECT role_title, slots_needed, slots_filled FROM team_requirements WHERE req_id = ?',
            [appRow.req_id]
          );
          if (reqRows.length > 0) {
            roleName = String(reqRows[0].role_title);
            const newFilled = Number(reqRows[0].slots_filled) + 1;
            const newStatus = newFilled >= Number(reqRows[0].slots_needed) ? 'filled' : 'open';
            await db.query(
              'UPDATE team_requirements SET slots_filled = ?, status = ? WHERE req_id = ?',
              [newFilled, newStatus, appRow.req_id]
            );
          }
        }

        await db.query(
          `INSERT INTO team_members (team_id, user_id, member_role, status)
           VALUES (?, ?, ?, 'active')
           ON DUPLICATE KEY UPDATE status = 'active', member_role = VALUES(member_role), joined_on = CURRENT_TIMESTAMP`,
          [appRow.team_id, appRow.user_id, roleName]
        );

        if (activeCount + 1 >= Number(appRow.max_members)) {
          await db.query("UPDATE teams SET status = 'full' WHERE team_id = ?", [appRow.team_id]);
        }
      }

      await db.query(
        'UPDATE applications SET status = ?, decided_on = CURRENT_TIMESTAMP WHERE application_id = ?',
        [decision, applicationId]
      );

      const notifyUserId =
        appRow.application_type === 'join_request'
          ? Number(appRow.user_id)
          : Number(appRow.leader_id);

      await createNotification(db, {
        userId: notifyUserId,
        type: 'application_decision',
        title: `Application ${decision} — ${appRow.team_name}`,
        body:
          appRow.application_type === 'join_request'
            ? `Your request to join ${appRow.team_name} was ${decision}.`
            : `${currentUser.name} ${decision} your invitation to ${appRow.team_name}.`,
        link: `/teams/${appRow.team_id}`,
      });

      res.json({ message: `Application ${decision}` });
    })
  );

  router.post(
    '/:id/leave',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.id, 'Team ID');
      const userId = req.user!.userId;

      const [teams] = await db.query<RowDataPacket[]>(
        'SELECT leader_id, team_name FROM teams WHERE team_id = ?',
        [teamId]
      );
      if (teams.length === 0) {
        throw new HttpError(404, 'Team not found');
      }
      if (Number(teams[0].leader_id) === userId) {
        throw new HttpError(400, 'Team leader cannot leave without transferring or closing the team');
      }

      const [memberRows] = await db.query<RowDataPacket[]>(
        "SELECT member_role FROM team_members WHERE team_id = ? AND user_id = ? AND status = 'active'",
        [teamId, userId]
      );
      if (memberRows.length === 0) {
        throw new HttpError(404, 'You are not an active member of this team');
      }

      await db.query(
        "UPDATE team_members SET status = 'left' WHERE team_id = ? AND user_id = ?",
        [teamId, userId]
      );
      await db.query("UPDATE teams SET status = 'recruiting' WHERE team_id = ? AND status = 'full'", [
        teamId,
      ]);

      if (req.body.postReplacementVacancy) {
        const roleTitle =
          typeof req.body.roleTitle === 'string' && req.body.roleTitle.trim()
            ? req.body.roleTitle.trim()
            : String(memberRows[0].member_role);
        const skillName =
          typeof req.body.skillName === 'string' && req.body.skillName.trim()
            ? req.body.skillName.trim()
            : 'Collaboration';
        await db.query(
          `INSERT INTO team_requirements (team_id, role_title, skill_name, slots_needed, is_replacement, status)
           VALUES (?, ?, ?, 1, 1, 'open')`,
          [teamId, roleTitle, skillName]
        );
      }

      await createNotification(db, {
        userId: Number(teams[0].leader_id),
        type: 'member_left',
        title: `Member left ${teams[0].team_name}`,
        body: `${req.user!.name} left the team. Consider posting a replacement vacancy if needed.`,
        link: `/teams/${teamId}`,
      });

      res.json({ message: 'You have left the team' });
    })
  );

  return router;
}

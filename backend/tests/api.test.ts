import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAuthToken } from '../src/middleware/auth.js';
import type { DbPool } from '../src/config/db.js';

function createMockDb(
  handler: (sql: string, params?: unknown[]) => unknown[]
): DbPool {
  return {
    async query(sql: string, params?: unknown[]) {
      return [handler(sql, params), []] as never;
    },
    async execute(sql: string, params?: unknown[]) {
      return [handler(sql, params), []] as never;
    },
    async getConnection() {
      throw new Error('Not used in unit mock');
    },
  };
}

describe('TeamUp API Routes & Business Rules', () => {
  it('GET /api/health returns service and SDG 4 status', async () => {
    const db = createMockDb(() => [{ '1': 1 }]);
    const app = createApp(db);

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.sdg).toContain('SDG 4');
    expect(res.body.database).toBe('connected');
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    const db = createMockDb(() => []);
    const app = createApp(db);

    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);

    const applyRes = await request(app).post('/api/teams/1/apply').send({ message: 'Hi' });
    expect(applyRes.status).toBe(401);
  });

  it('rejects duplicate email/USN on registration (FR-01)', async () => {
    const db = createMockDb((sql) => {
      if (sql.includes('FROM colleges')) return [{ college_id: 1 }];
      if (sql.includes('FROM users WHERE email')) return [{ user_id: 1 }];
      return [];
    });
    const app = createApp(db);

    const res = await request(app).post('/api/auth/register').send({
      name: 'Supreeth',
      email: 'supreeth@kletech.ac.in',
      password: 'Password123!',
      usn: '01FE25BCS184',
      collegeId: 1,
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('already exists');
  });

  it('prevents duplicate pending join request for the same team (Business Rule 6)', async () => {
    const token = signAuthToken({
      userId: 5,
      email: 'ananya@kletech.ac.in',
      name: 'Ananya',
      role: 'student',
      collegeId: 1,
    });

    const db = createMockDb((sql) => {
      if (sql.includes('FROM teams WHERE team_id')) {
        return [{ team_id: 1, team_name: 'EduBridge', leader_id: 1, status: 'recruiting' }];
      }
      if (sql.includes('FROM team_members')) return [];
      if (sql.includes('FROM applications WHERE team_id')) return [{ application_id: 1 }];
      return [];
    });
    const app = createApp(db);

    const res = await request(app)
      .post('/api/teams/1/apply')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Joining again' });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('pending request');
  });

  it('blocks non-leader from accepting or rejecting a join request (Business Rule 5)', async () => {
    const nonLeaderToken = signAuthToken({
      userId: 2,
      email: 'vijay@kletech.ac.in',
      name: 'Vijay',
      role: 'student',
      collegeId: 1,
    });

    const db = createMockDb((sql) => {
      if (sql.includes('FROM applications a')) {
        return [
          {
            application_id: 1,
            team_id: 1,
            user_id: 5,
            req_id: 1,
            application_type: 'join_request',
            status: 'pending',
            leader_id: 1,
            team_name: 'EduBridge Builders',
            max_members: 4,
          },
        ];
      }
      return [];
    });
    const app = createApp(db);

    const res = await request(app)
      .patch('/api/teams/applications/1')
      .set('Authorization', `Bearer ${nonLeaderToken}`)
      .send({ decision: 'accepted' });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Only the team leader');
  });

  it('restricts collaboration feedback to active teammates (Business Rule 9)', async () => {
    const token = signAuthToken({
      userId: 4,
      email: 'mahesh@kletech.ac.in',
      name: 'Mahesh',
      role: 'student',
      collegeId: 1,
    });

    const db = createMockDb((sql) => {
      if (sql.includes('FROM team_members')) return [{ cnt: 1 }];
      return [];
    });
    const app = createApp(db);

    const res = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${token}`)
      .send({ teamId: 1, toUserId: 2, rating: 5, comment: 'Great work' });

    expect(res.status).toBe(403);
  });
});

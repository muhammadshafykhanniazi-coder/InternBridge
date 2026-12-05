// Step 8a: the opportunities board and the student's own CV / photo.
const fs = require('fs');
const request = require('supertest');
const { createApp } = require('../../src/app');
const env = require('../../src/config/env');
const { startDB, clearDB, stopDB } = require('../helpers/db');
const { loginAs } = require('../helpers/factory');
const { buildScopeWorld } = require('../helpers/scopeWorld');
const { Opportunity, StudentProfile, AuditLog } = require('../../src/models');

const app = createApp();
let w;
const tokens = {};
const auth = (who) => ({ Authorization: `Bearer ${tokens[who]}` });
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const PDF = Buffer.from('%PDF-1.4 my cv');

beforeAll(startDB, 120000);
afterAll(async () => {
  await stopDB();
  fs.rmSync(env.uploadDir, { recursive: true, force: true });
});
beforeEach(async () => {
  await clearDB();
  w = await buildScopeWorld();
  tokens.incharge = await loginAs(app, 'incharge@university.edu.pk');
  tokens.student = await loginAs(app, 'student@university.edu.pk'); // BSCS
  tokens.ee = await loginAs(app, 'ee1@university.edu.pk'); // BSEE
  tokens.faculty = await loginAs(app, 'faculty@university.edu.pk');
});

describe('Opportunities board', () => {
  test('the Incharge posts a link with a poster; students of that program see it', async () => {
    const res = await request(app)
      .post('/api/v1/opportunities')
      .set(auth('incharge'))
      .field('title', 'Backend Intern (Summer)')
      .field('company', 'Acme Software')
      .field('link', 'https://acme.example/jobs/42')
      .field('programs', JSON.stringify([String(w.programs.bscs._id)]))
      .attach('file', PNG, { filename: 'poster.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.opportunity.hasPoster).toBe(true);
    const id = res.body.opportunity._id;

    const cs = await request(app).get('/api/v1/opportunities').set(auth('student'));
    expect(cs.body.opportunities.map((o) => o._id)).toEqual([id]);
    const ee = await request(app).get('/api/v1/opportunities').set(auth('ee'));
    expect(ee.body.opportunities).toHaveLength(0);

    const poster = await request(app).get(`/api/v1/opportunities/${id}/poster`).set(auth('student'));
    expect(poster.status).toBe(200);
    expect(poster.headers['content-type']).toMatch(/image\/png/);
    const eePoster = await request(app).get(`/api/v1/opportunities/${id}/poster`).set(auth('ee'));
    expect(eePoster.status).toBe(404);
    expect(await AuditLog.countDocuments({ action: 'opportunity.created' })).toBe(1);
  });

  test('an opportunity with no programs is for everyone; closed and hidden ones disappear', async () => {
    await Opportunity.create({ title: 'Open to all', company: 'A', link: 'https://a.example' });
    await Opportunity.create({ title: 'Closed one', company: 'B', link: 'https://b.example', closesAt: new Date(Date.now() - 86400000) });
    await Opportunity.create({ title: 'Hidden one', company: 'C', link: 'https://c.example', isActive: false });
    const ee = await request(app).get('/api/v1/opportunities').set(auth('ee'));
    expect(ee.body.opportunities.map((o) => o.title)).toEqual(['Open to all']);
    const all = await request(app).get('/api/v1/opportunities?includeClosed=true').set(auth('incharge'));
    expect(all.body.opportunities).toHaveLength(3);
  });

  test('only http(s) links are accepted and posters must be images', async () => {
    const bad = await request(app).post('/api/v1/opportunities').set(auth('incharge'))
      .send({ title: 'Bad link', company: 'X', link: 'javascript:alert(1)' });
    expect(bad.status).toBe(400);
    const pdf = await request(app).post('/api/v1/opportunities').set(auth('incharge'))
      .field('title', 'PDF poster').field('company', 'X').field('link', 'https://x.example')
      .attach('file', PDF, { filename: 'p.pdf', contentType: 'application/pdf' });
    expect(pdf.status).toBe(400);
    expect(await Opportunity.countDocuments()).toBe(0);
  });

  test('students and faculty cannot post; the Incharge can hide a post', async () => {
    const body = { title: 'Try post', company: 'X', link: 'https://x.example' };
    expect((await request(app).post('/api/v1/opportunities').set(auth('student')).send(body)).status).toBe(403);
    expect((await request(app).get('/api/v1/opportunities').set(auth('faculty'))).status).toBe(403);
    const opp = await Opportunity.create(body);
    const hide = await request(app).patch(`/api/v1/opportunities/${opp._id}`).set(auth('incharge')).send({ isActive: false });
    expect(hide.status).toBe(200);
    const cs = await request(app).get('/api/v1/opportunities').set(auth('student'));
    expect(cs.body.opportunities).toHaveLength(0);
  });
});

describe('Profile completeness, CV and photo', () => {
  test('/me shows completeness and it rises as the student fills the profile', async () => {
    const before = await request(app).get('/api/v1/me').set(auth('student'));
    expect(before.body.completeness.percent).toBe(0);

    const patch = await request(app).patch('/api/v1/me/profile').set(auth('student'))
      .send({ phone: '0300 1234567', cnic: '35202-1234567-1', skills: ['Node', 'React', 'MongoDB'] });
    expect(patch.body.completeness.percent).toBe(60);

    const cv = await request(app).post('/api/v1/me/files/cv').set(auth('student'))
      .attach('file', PDF, { filename: 'cv.pdf', contentType: 'application/pdf' });
    expect(cv.status).toBe(201);
    const photo = await request(app).post('/api/v1/me/files/photo').set(auth('student'))
      .attach('file', PNG, { filename: 'me.png', contentType: 'image/png' });
    expect(photo.body.completeness.percent).toBe(100);

    const download = await request(app).get('/api/v1/me/files/cv').set(auth('student'));
    expect(download.status).toBe(200);
    const staff = await request(app).get('/api/v1/me').set(auth('incharge'));
    expect(staff.body.completeness).toBeNull();
  });

  test('a CV must be a PDF and the old file is replaced', async () => {
    const wrong = await request(app).post('/api/v1/me/files/cv').set(auth('student'))
      .attach('file', PNG, { filename: 'cv.png', contentType: 'image/png' });
    expect(wrong.status).toBe(400);
    await request(app).post('/api/v1/me/files/cv').set(auth('student')).attach('file', PDF, { filename: 'a.pdf', contentType: 'application/pdf' });
    const first = (await StudentProfile.findById(w.csStudent1._id)).cvFileKey;
    await request(app).post('/api/v1/me/files/cv').set(auth('student')).attach('file', PDF, { filename: 'b.pdf', contentType: 'application/pdf' });
    const second = (await StudentProfile.findById(w.csStudent1._id)).cvFileKey;
    expect(second).not.toBe(first);
    expect(fs.existsSync(`${env.uploadDir}/${first}`)).toBe(false);
    expect((await request(app).post('/api/v1/me/files/resume').set(auth('student'))).status).toBe(404);
  });
});

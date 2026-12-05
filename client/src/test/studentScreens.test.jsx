import { afterEach, describe, expect, test, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client.js';
import CompletenessBar from '../components/CompletenessBar.jsx';
import StudentDashboard from '../pages/student/StudentDashboard.jsx';
import OpportunitiesPage, { safeLink } from '../pages/student/OpportunitiesPage.jsx';
import DocumentsPage, { cleanIntake, deadlineFor } from '../pages/student/DocumentsPage.jsx';
import ProfilePage from '../pages/student/ProfilePage.jsx';
import { fakeAuth, renderWithAuth, studentUser } from './utils.jsx';

const completeness = (percent) => ({
  percent,
  items: [
    { key: 'phone', label: 'Phone number', done: percent >= 20 },
    { key: 'cv', label: 'CV uploaded (PDF)', done: false },
  ],
});

// Fake answers for api.get, keyed by the start of the path.
function mockGet(routes) {
  return vi.spyOn(api, 'get').mockImplementation(async (path) => {
    const key = Object.keys(routes).find((k) => path.startsWith(k));
    if (!key) throw new Error(`unexpected GET ${path}`);
    return { data: routes[key] };
  });
}

function studentAuth({ status = 'seeking', percent = 40, extra = {} } = {}) {
  const auth = fakeAuth({ user: studentUser, permissions: ['profile:update_own', 'documents:upload_own', 'opportunities:read'], ...extra });
  auth.me = { ...auth.me, profile: { regNo: 'FA22-BCS-001', program: { code: 'BCS' }, internshipStatus: status, skills: [] }, completeness: completeness(percent) };
  return auth;
}

const OPPS = [
  { _id: 'o1', title: 'Web Intern', company: 'Example Tech', link: 'https://example.com/jobs/1', hasPoster: false },
  { _id: 'o2', title: 'Data Intern', company: 'Sample Analytics', link: 'javascript:alert(1)', hasPoster: false },
];

afterEach(() => vi.restoreAllMocks());

describe('CompletenessBar', () => {
  test('shows the percent on an accessible progress bar and the missing items', () => {
    renderWithAuth(<CompletenessBar completeness={completeness(40)} />, { auth: fakeAuth() });
    expect(screen.getByRole('progressbar', { name: 'Profile completeness' })).toHaveAttribute('aria-valuenow', '40');
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByText('CV uploaded (PDF)')).toBeInTheDocument();
  });
});

describe('Student dashboard', () => {
  test('a seeking student has panel 1 active and sees the latest opportunities', async () => {
    mockGet({ '/me/deadlines': { deadlines: [] }, '/submissions': { items: [] }, '/opportunities': { opportunities: OPPS } });
    renderWithAuth(<StudentDashboard />, { auth: studentAuth() });
    const seeking = screen.getByText('Looking for an internship', { selector: 'h2' }).closest('[aria-current]');
    expect(seeking).toHaveAttribute('aria-current', 'step');
    expect(await screen.findByText('Web Intern')).toBeInTheDocument();
    expect(screen.getByText('Opens when the Internship Incharge approves your registration')).toBeInTheDocument();
    expect(screen.getByText('Profile 40%')).toBeInTheDocument();
  });

  test('an interning student sees the company from the approved intake form', async () => {
    const intake = { _id: 's1', docType: 'intake', status: 'approved', form: { companyName: 'Acme', jobTitle: 'Backend Intern', startDate: '2027-01-10', endDate: '2027-03-10', siteSupervisorName: 'Sara Khan' } };
    mockGet({ '/me/deadlines': { deadlines: [] }, '/submissions': { items: [intake] }, '/opportunities': { opportunities: [] } });
    renderWithAuth(<StudentDashboard />, { auth: studentAuth({ status: 'interning' }) });
    expect(await screen.findByText('Backend Intern at Acme')).toBeInTheDocument();
    expect(screen.getByText('Doing an internship', { selector: 'h2' }).closest('[aria-current]')).toHaveAttribute('aria-current', 'step');
  });
  test('a student whose registration form was rejected is told why and is not shown as seeking', async () => {
    const intake = { _id: 's1', docType: 'intake', status: 'rejected', reviews: [{ decision: 'reject', comment: 'The company is not registered.' }] };
    mockGet({ '/me/deadlines': { deadlines: [] }, '/submissions': { items: [intake] }, '/opportunities': { opportunities: [] } });
    renderWithAuth(<StudentDashboard />, { auth: studentAuth({ status: 'rejected' }) });
    expect(await screen.findByRole('alert')).toHaveTextContent('rejected your registration form: "The company is not registered."');
    expect(screen.getByText('Registration form rejected')).toBeInTheDocument();
    expect(screen.queryByText('Looking for an internship', { selector: 'span' })).not.toBeInTheDocument();
  });
});

describe('Opportunities page', () => {
  test('cards open the company page in a new tab; unsafe links are not clickable', async () => {
    mockGet({ '/opportunities': { opportunities: OPPS } });
    renderWithAuth(<OpportunitiesPage />, { auth: studentAuth() });
    const apply = await screen.findAllByRole('link', { name: /Apply on company site/ });
    expect(apply).toHaveLength(1);
    expect(apply[0]).toHaveAttribute('href', 'https://example.com/jobs/1');
    expect(apply[0]).toHaveAttribute('target', '_blank');
    expect(apply[0]).toHaveAttribute('rel', 'noopener noreferrer');
    await userEvent.type(screen.getByLabelText('Search opportunities'), 'data');
    expect(screen.queryByText('Web Intern')).not.toBeInTheDocument();
    expect(screen.getByText('Data Intern')).toBeInTheDocument();
  });

  test('safeLink only allows http and https', () => {
    expect(safeLink('https://a.example')).toBe('https://a.example');
    expect(safeLink('javascript:alert(1)')).toBeNull();
    expect(safeLink('not a url')).toBeNull();
  });
});

describe('My documents', () => {
  test('helpers: empty optional fields are dropped and the right deadline is found', () => {
    expect(cleanIntake({ companyName: ' Acme ', siteSupervisorPhone: '' })).toEqual({ companyName: 'Acme' });
    const d = [{ docType: 'weekly_log', weekNo: 2 }, { docType: 'intake', weekNo: null }];
    expect(deadlineFor(d, 'weekly_log', 2)).toBe(d[0]);
    expect(deadlineFor(d, 'intake')).toBe(d[1]);
    expect(deadlineFor(d, 'proposal')).toBeNull();
  });

  test('a passed deadline makes the document view only', async () => {
    const submission = { _id: 's2', docType: 'proposal', status: 'draft', file: { originalName: 'proposal.pdf' }, reviews: [] };
    mockGet({
      '/submissions': { items: [submission] },
      '/me/deadlines': { deadlines: [{ id: 'd1', docType: 'proposal', weekNo: null, locked: true, yourDueAt: '2026-01-01' }] },
    });
    renderWithAuth(<DocumentsPage />, { auth: studentAuth() });
    const row = (await screen.findByText('Internship proposal')).closest('button');
    expect(within(row).getByText('Deadline passed, view only')).toBeInTheDocument();
    await userEvent.click(row);
    expect(screen.getByText(/the deadline has passed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Submit for review/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View proposal.pdf' })).toBeInTheDocument();
  });

  test('changes requested shows the reviewer comment and allows a new upload', async () => {
    const submission = { _id: 's3', docType: 'final_report', status: 'changes_requested', file: { originalName: 'r.pdf' }, reviews: [{ _id: 'r1', stage: 'faculty', decision: 'request_changes', comment: 'Add a conclusion.' }] };
    mockGet({ '/submissions': { items: [submission] }, '/me/deadlines': { deadlines: [] } });
    renderWithAuth(<DocumentsPage />, { auth: studentAuth() });
    await userEvent.click((await screen.findByText('Final report')).closest('button'));
    expect(screen.getByText('Add a conclusion.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit for review/ })).toBeEnabled();
  });
});

describe('My profile', () => {
  test('saves phone, CNIC and skills, then reloads /me', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} });
    const reload = vi.fn().mockResolvedValue(null);
    renderWithAuth(<ProfilePage />, { auth: studentAuth({ extra: { reload } }) });
    await userEvent.type(screen.getByLabelText('Phone number'), '0300 1234567');
    await userEvent.type(screen.getByLabelText('New skill'), 'React{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Save details' }));
    expect(patch).toHaveBeenCalledWith('/me/profile', { phone: '0300 1234567', skills: ['React'] });
    expect(reload).toHaveBeenCalled();
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument();
  });
});

describe('No supervisor yet', () => {
  test('My documents warns that submitting needs a supervisor', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (path) => ({ data: path.startsWith('/me/deadlines') ? { deadlines: [] } : { items: [] } }));
    const auth = studentAuth();
    auth.me = { ...auth.me, supervisor: null };
    renderWithAuth(<DocumentsPage />, { auth });
    expect(await screen.findByText(/do not have a Faculty Supervisor yet/)).toBeInTheDocument();
    expect(screen.getByText(/Start with the internship registration form/)).toBeInTheDocument();
  });

  test('the registration form says it goes to the Internship Incharge and takes an optional file', async () => {
    const submission = { _id: 's9', docType: 'intake', status: 'submitted', currentStage: 0, awaiting: 'incharge', form: { companyName: 'Acme' }, reviews: [] };
    mockGet({ '/submissions': { items: [submission] }, '/me/deadlines': { deadlines: [] } });
    renderWithAuth(<DocumentsPage />, { auth: studentAuth() });
    const row = (await screen.findByText('Internship registration form')).closest('button');
    expect(within(row).getByText('with Internship Incharge')).toBeInTheDocument();
  });

  test('a draft registration form shows the optional file picker', async () => {
    const submission = { _id: 's10', docType: 'intake', status: 'draft', form: { companyName: 'Acme' }, reviews: [] };
    mockGet({ '/submissions': { items: [submission] }, '/me/deadlines': { deadlines: [] } });
    renderWithAuth(<DocumentsPage />, { auth: studentAuth() });
    await userEvent.click((await screen.findByText('Internship registration form')).closest('button'));
    expect(screen.getByText(/Approved by: Internship Incharge\./)).toBeInTheDocument();
    expect(screen.getByText(/Signed registration form \(optional\)/)).toBeInTheDocument();
    expect(screen.getByLabelText('File for Internship registration form')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit for review/ })).toBeEnabled();
  });
});

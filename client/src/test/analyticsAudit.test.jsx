import { afterEach, describe, expect, test, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client.js';
import AnalyticsPage, { documentRows } from '../pages/staff/AnalyticsPage.jsx';
import AuditLogPage from '../pages/staff/AuditLogPage.jsx';
import { fakeAuth, renderWithAuth, hodUser } from './utils.jsx';

const OVERVIEW = {
  students: { total: 5, seeking: 3, interning: 1, rejected: 1, withoutSupervisor: 2 },
  byProgram: [{ program: 'BCS', seeking: 2, interning: 1, rejected: 1 }, { program: 'BSE', seeking: 1, interning: 0, rejected: 0 }],
  documents: [{ docType: 'intake', label: 'Internship intake form', draft: 1, submitted: 2, changes_requested: 1, approved: 3, rejected: 1 }],
  marks: { complete: 2, released: 1, average: 72.5, distribution: [{ label: '70-79', count: 2 }] },
  workload: [{ name: 'Mr Usman Tariq', students: 2 }],
  openOpportunities: 2,
};

afterEach(() => vi.restoreAllMocks());

describe('Analytics', () => {
  test('stat tiles and the table view show the numbers for the HOD', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: OVERVIEW });
    renderWithAuth(<AnalyticsPage />, { auth: fakeAuth({ user: hodUser, permissions: ['analytics:read'] }) });
    expect(await screen.findByText('Internship overview')).toBeInTheDocument();
    expect(screen.getByText('Your department. Numbers update as students submit documents and receive marks.')).toBeInTheDocument();
    expect(screen.getByText('72.5')).toBeInTheDocument();
    expect(screen.getByText('20% of students')).toBeInTheDocument();
    expect(screen.getByText('1 registration rejected (not counted)')).toBeInTheDocument();
    const programTable = screen.getByText('Students by program').closest('div').querySelector('table');
    expect(within(programTable).getByText('BSE')).toBeInTheDocument();
  });

  test('documentRows folds changes requested and rejected together', () => {
    expect(documentRows(OVERVIEW.documents)).toEqual([{ label: 'Intake form', approved: 3, waiting: 2, needsWork: 2, draft: 1 }]);
  });
});

describe('Audit log', () => {
  const entry = { _id: 'a1', at: '2026-12-05T10:00:00Z', action: 'policy.changed', entityType: 'MarkingPolicy', actor: { name: 'Dr Kamran Javed', email: 'incharge@u.pk' }, actorRole: 'internship_incharge', before: { committeeMax: 10 }, after: { committeeMax: 5 }, reason: null };

  test('rows open to show before and after; filters are sent to the server', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (path) => ({ data: path === '/audit/actions' ? { actions: ['auth.login_success', 'policy.changed'] } : { items: [entry], total: 1, page: 1, limit: 25 } }));
    renderWithAuth(<AuditLogPage />, { auth: fakeAuth({ user: hodUser, permissions: ['audit:read'] }) });
    await userEvent.click(await screen.findByText('Dr Kamran Javed'));
    expect(screen.getByText(/"committeeMax": 5/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Action'), 'policy.changed');
    await userEvent.type(screen.getByLabelText('Who (name or email)'), 'kamran');
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(get).toHaveBeenLastCalledWith('/audit', { params: { action: 'policy.changed', actor: 'kamran', page: 1, limit: 25 } });
  });
});

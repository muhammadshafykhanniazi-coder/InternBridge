import { beforeEach, describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client.js';
import SiteEvaluationPage from '../pages/site/SiteEvaluationPage.jsx';
import { fakeAuth, renderWithAuth } from './utils.jsx';

const TOKEN = 'a'.repeat(64);
const INFO = {
  supervisor: { name: 'Sara Khan' },
  linkExpiresAt: '2027-01-20T00:00:00.000Z',
  student: { name: 'Ali Raza', regNo: 'FA22-BCS-001', program: 'BS Computer Science' },
  internship: { companyName: 'Acme Software', jobTitle: 'Backend Intern', startDate: '2027-01-10', endDate: '2027-03-10' },
  finalReportAvailable: true,
  maxMarks: 40,
  evaluation: null,
};

const renderPage = () => renderWithAuth(<SiteEvaluationPage />, { auth: fakeAuth(), route: `/evaluate/${TOKEN}`, path: '/evaluate/:token' });

describe('SiteEvaluationPage', () => {
  beforeEach(() => vi.restoreAllMocks());

  test('shows the student and lets the supervisor submit after confirming', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: INFO });
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} });
    renderPage();

    expect(await screen.findByText('Internship evaluation for Ali Raza')).toBeInTheDocument();
    expect(screen.getByText(/Read the student's final report/)).toHaveAttribute('href', `/api/v1/site-eval/${TOKEN}/final-report`);

    await userEvent.type(screen.getByLabelText('Marks (0 to 40)'), '34');
    await userEvent.click(screen.getByRole('button', { name: 'Submit evaluation' }));
    expect(screen.getByText(/cannot be changed/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, submit' }));

    expect(await screen.findByText('Thank you')).toBeInTheDocument();
    expect(post).toHaveBeenNthCalledWith(1, `/site-eval/${TOKEN}`, { marks: 34, remarks: undefined });
    expect(post).toHaveBeenNthCalledWith(2, `/site-eval/${TOKEN}/finalize`);
  });

  test('a used or expired link explains itself', async () => {
    vi.spyOn(api, 'get').mockRejectedValue({ response: { status: 410, data: { error: { code: 'GONE', message: 'This link has expired.' } } } });
    renderPage();
    expect(await screen.findByText('This link can no longer be used')).toBeInTheDocument();
    expect(screen.getByText('This link has expired.')).toBeInTheDocument();
  });

  test('server validation errors are shown', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: INFO });
    vi.spyOn(api, 'post').mockRejectedValue({ response: { status: 400, data: { error: { message: 'Marks must be between 0 and 40.' } } } });
    renderPage();
    await userEvent.type(await screen.findByLabelText('Marks (0 to 40)'), '45');
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Marks must be between 0 and 40.');
  });
});

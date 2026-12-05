import { describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage, { formatWait } from '../pages/LoginPage.jsx';
import ChangePasswordPage, { PASSWORD_CHECKS } from '../pages/ChangePasswordPage.jsx';
import AppShell from '../layouts/AppShell.jsx';
import { fakeAuth, renderWithAuth, studentUser, hodUser } from './utils.jsx';

describe('LoginPage', () => {
  test('shows the server error message', async () => {
    const login = vi.fn().mockRejectedValue({ response: { data: { error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is wrong.' } } } });
    renderWithAuth(<LoginPage />, { auth: fakeAuth({ login }) });
    await userEvent.type(screen.getByLabelText('Email'), 'ali@university.edu.pk');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is wrong.');
    expect(login).toHaveBeenCalledWith('ali@university.edu.pk', 'nope', { portal: 'student' });
  });

  test('a wrong password shows how many attempts are left', async () => {
    const login = vi.fn().mockRejectedValue({ response: { status: 401, data: { error: { code: 'UNAUTHENTICATED', message: 'Email or password is incorrect.', attemptsLeft: 3 } } } });
    renderWithAuth(<LoginPage />, { auth: fakeAuth({ login }) });
    await userEvent.type(screen.getByLabelText('Email'), 'ali@university.edu.pk');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('3 attempts left before sign-in is locked for 2 minutes.')).toBeInTheDocument();
  });

  test('when locked, the button counts down and no login is sent', async () => {
    const login = vi.fn().mockRejectedValue({ response: { status: 429, data: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many failed login attempts.', retryAfter: 105 } } } });
    renderWithAuth(<LoginPage />, { auth: fakeAuth({ login }) });
    await userEvent.type(screen.getByLabelText('Email'), 'ali@university.edu.pk');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    const button = await screen.findByRole('button', { name: /Try again in 1:4\d/ });
    expect(button).toBeDisabled();
    expect(screen.getByText(/Too many failed attempts/)).toBeInTheDocument();
    expect(login).toHaveBeenCalledTimes(1);
  });

  test('formatWait shows minutes and seconds', () => {
    expect(formatWait(120)).toBe('2:00');
    expect(formatWait(65)).toBe('1:05');
    expect(formatWait(0.2)).toBe('0:01');
    expect(formatWait(-3)).toBe('0:00');
  });

  test('the Staff tab needs a role and sends it with the login', async () => {
    const login = vi.fn().mockResolvedValue({ user: hodUser });
    renderWithAuth(<LoginPage />, { auth: fakeAuth({ login }) });
    expect(screen.queryByLabelText('Role')).not.toBeInTheDocument(); // Student tab has no role
    await userEvent.click(screen.getByRole('tab', { name: 'Staff' }));
    await userEvent.type(screen.getByLabelText('Email'), 'sana.malik@comsats.edu.pk');
    await userEvent.type(screen.getByLabelText('Password'), 'Demo@12345');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose your role.');
    expect(login).not.toHaveBeenCalled();
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'hod');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(login).toHaveBeenCalledWith('sana.malik@comsats.edu.pk', 'Demo@12345', { portal: 'staff', role: 'hod' });
  });

  test('a student account on the Staff tab shows the server message', async () => {
    const login = vi.fn().mockRejectedValue({ response: { data: { error: { code: 'WRONG_PORTAL', message: 'This is a student account. Please sign in on the Student tab.' } } } });
    renderWithAuth(<LoginPage />, { auth: fakeAuth({ login }) });
    await userEvent.click(screen.getByRole('tab', { name: 'Staff' }));
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'faculty_supervisor');
    await userEvent.type(screen.getByLabelText('Email'), 'fa24-bcs-001@isbstudent.comsats.edu.pk');
    await userEvent.type(screen.getByLabelText('Password'), 'Demo@12345');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Student tab');
  });
});

describe('ChangePasswordPage', () => {
  test('rules match the server rule', () => {
    const passes = (p) => PASSWORD_CHECKS.every((c) => c.test(p));
    expect(passes('Strong@123')).toBe(true);
    expect(passes('weak')).toBe(false);
    expect(passes('NoSymbol123')).toBe(false);
  });

  test('refuses to send when the passwords do not match', async () => {
    const changePassword = vi.fn();
    renderWithAuth(<ChangePasswordPage />, { auth: fakeAuth({ user: { ...studentUser, mustChangePassword: true }, changePassword }) });
    expect(screen.getByRole('heading')).toHaveTextContent('Choose your own password');
    await userEvent.type(screen.getByLabelText('Current (temporary) password'), 'Temp@1234');
    await userEvent.type(screen.getByLabelText('New password'), 'Strong@123');
    await userEvent.type(screen.getByLabelText('Repeat new password'), 'Strong@124');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(screen.getByRole('alert')).toHaveTextContent('do not match');
    expect(changePassword).not.toHaveBeenCalled();
  });
});

describe('AppShell menu', () => {
  test('student menu', () => {
    renderWithAuth(<AppShell />, { auth: fakeAuth({ user: studentUser, permissions: ['documents:upload_own', 'profile:update_own'] }) });
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('My documents');
    expect(nav).not.toHaveTextContent('Students');
    expect(screen.getByText(/Welcome : Ali Raza/)).toBeInTheDocument();
  });

  test('HOD menu has no Users or Deadlines', () => {
    renderWithAuth(<AppShell />, { auth: fakeAuth({ user: hodUser, permissions: ['profile:read', 'analytics:read'] }) });
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('Students');
    expect(nav).not.toHaveTextContent('Users');
    expect(nav).not.toHaveTextContent('Deadlines');
  });
});

import { describe, expect, test } from 'vitest';
import { screen } from '@testing-library/react';
import { Route } from 'react-router';
import ProtectedRoute from '../auth/ProtectedRoute.jsx';
import { fakeAuth, renderWithAuth, studentUser } from './utils.jsx';

function renderGuarded(auth, permissions = []) {
  return renderWithAuth(<ProtectedRoute permissions={permissions} />, {
    auth,
    route: '/secret',
    path: '/secret',
    extraRoutes: (
      <>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/change-password" element={<p>change password page</p>} />
      </>
    ),
  });
}

describe('ProtectedRoute', () => {
  test('not logged in: goes to login', () => {
    renderGuarded(fakeAuth());
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  test('temporary password: goes to change password first', () => {
    renderGuarded(fakeAuth({ user: { ...studentUser, mustChangePassword: true } }));
    expect(screen.getByText('change password page')).toBeInTheDocument();
  });

  test('missing permission: shows "No access"', () => {
    renderGuarded(fakeAuth({ user: studentUser, permissions: ['profile:read_own'] }), ['users:manage']);
    expect(screen.getByRole('heading', { name: 'No access' })).toBeInTheDocument();
  });
});

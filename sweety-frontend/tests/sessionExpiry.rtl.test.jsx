import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';
import { storeAuthSession } from '../src/services/api.js';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('expired API sessions', () => {
  it('clears the token and returns the user to Login after a protected request returns 401', async () => {
    storeAuthSession('expired-token', { id: 7, name: 'Asha', email: 'asha@example.com' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 401,
      ok: false,
      headers: { get: () => 'application/json' },
      json: vi.fn(),
    }));

    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Login' }, { timeout: 3000 })).toBeInTheDocument();
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent('Your session has expired. Please log in again.');
    expect(sessionStorage.getItem('sweety-auth-token')).toBeNull();
  });
});

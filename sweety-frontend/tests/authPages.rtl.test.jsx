import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import AppLayout from '../src/layouts/AppLayout.jsx';
import Login from '../src/pages/Login.jsx';
import Register from '../src/pages/Register.jsx';
import { ThemeProvider } from '../src/hooks/ThemeContext.jsx';

const api = vi.hoisted(() => ({ loginUser: vi.fn(), registerUser: vi.fn() }));

vi.mock('../src/services/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loginUser: api.loginUser,
  registerUser: api.registerUser,
}));

function CurrentPath() {
  return <p data-testid="current-path">{useLocation().pathname}</p>;
}

function renderAuthPage(page) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[page === 'register' ? '/register' : '/login']}>
        <CurrentPath />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<p>Readings page</p>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
});

describe('authentication pages', () => {
  it('logs in and stores the token in local storage when Remember me is selected', async () => {
    const user = userEvent.setup();
    api.loginUser.mockResolvedValue({ token: 'login-token', user: { id: 3, name: 'Asha Kumar', email: 'asha@example.com' } });
    renderAuthPage('login');

    await user.type(screen.getByLabelText('Email address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByLabelText('Remember me'));
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await screen.findByText('Readings page');
    expect(api.loginUser).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'password123', remember: true });
    expect(localStorage.getItem('sweety-auth-token')).toBe('login-token');
    expect(JSON.parse(localStorage.getItem('sweety-auth-user'))).toEqual({ id: 3, name: 'Asha Kumar', email: 'asha@example.com' });
    expect(sessionStorage.getItem('sweety-auth-token')).toBeNull();
  });

  it('stores an ordinary login session in session storage', async () => {
    const user = userEvent.setup();
    api.loginUser.mockResolvedValue({ token: 'session-token', user: { id: 4, name: 'Ravi', email: 'ravi@example.com' } });
    renderAuthPage('login');

    await user.type(screen.getByLabelText('Email address'), 'ravi@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await screen.findByText('Readings page');
    expect(sessionStorage.getItem('sweety-auth-token')).toBe('session-token');
    expect(localStorage.getItem('sweety-auth-token')).toBeNull();
  });

  it('shows the exact server login error', async () => {
    const user = userEvent.setup();
    api.loginUser.mockRejectedValue(new Error('Invalid email or password.'));
    renderAuthPage('login');

    await user.type(screen.getByLabelText('Email address'), 'wrong@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('registers through the API and stores the returned token for this session', async () => {
    const user = userEvent.setup();
    api.registerUser.mockResolvedValue({ token: 'register-token', user: { id: 5, name: 'Mina', email: 'mina@example.com' } });
    renderAuthPage('register');

    await user.type(screen.getByLabelText('Name'), 'Mina');
    await user.type(screen.getByLabelText('Email address'), 'mina@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    await screen.findByText('Readings page');
    expect(api.registerUser).toHaveBeenCalledWith({ name: 'Mina', email: 'mina@example.com', password: 'password123' });
    expect(sessionStorage.getItem('sweety-auth-token')).toBe('register-token');
  });

  it('shows the exact duplicate-email server error on Register', async () => {
    const user = userEvent.setup();
    api.registerUser.mockRejectedValue(new Error('This email is already registered. Log in instead.'));
    renderAuthPage('register');

    await user.type(screen.getByLabelText('Name'), 'Mina');
    await user.type(screen.getByLabelText('Email address'), 'mina@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This email is already registered. Log in instead.');
  });

  it('logout clears the stored token and user profile from both storages', async () => {
    const user = userEvent.setup();
    localStorage.setItem('sweety-auth-token', 'local-token');
    sessionStorage.setItem('sweety-auth-token', 'active-token');
    sessionStorage.setItem('sweety-auth-user', JSON.stringify({ id: 6, name: 'Noor', email: 'noor@example.com' }));
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/']}>
          <CurrentPath />
          <Routes>
            <Route path="/" element={<AppLayout />}><Route index element={<p>Protected content</p>} /></Route>
            <Route path="/login" element={<p>Login route</p>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Logout' }));

    await waitFor(() => expect(screen.getByTestId('current-path')).toHaveTextContent('/login'));
    expect(localStorage.getItem('sweety-auth-token')).toBeNull();
    expect(sessionStorage.getItem('sweety-auth-token')).toBeNull();
    expect(sessionStorage.getItem('sweety-auth-user')).toBeNull();
  });
});

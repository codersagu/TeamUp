import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { SocketProvider } from '../src/context/SocketContext';
import { HomePage } from '../src/pages/HomePage';
import { AuthPage } from '../src/pages/AuthPage';

describe('TeamUp Frontend UI', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ events: [], teams: [], colleges: [] }),
      })
    );
  });

  it('renders HomePage hero, SDG 4 badge, and activity categories', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <SocketProvider>
            <HomePage />
          </SocketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Find your team\. Take part\. Build something remarkable\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/SDG 4 — Quality Education/i)).toBeInTheDocument();
    expect(screen.getByText('Hackathon')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
    expect(screen.getByText('Cultural')).toBeInTheDocument();
  });

  it('renders AuthPage with Sign In and demo accounts', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <SocketProvider>
            <AuthPage />
          </SocketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Sign in to TeamUp/i)).toBeInTheDocument();
    expect(screen.getByText(/Team Leader \(Supreeth\)/i)).toBeInTheDocument();
  });
});

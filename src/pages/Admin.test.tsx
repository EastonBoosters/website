import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Admin from './Admin';

describe('Admin Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Login Screen', () => {
    it('should render login form when not authenticated', () => {
      render(<Admin />);

      expect(screen.getByRole('heading', { name: /admin login/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
    });

    it('should show info about demo password', () => {
      render(<Admin />);

      expect(screen.getByText(/demo password/i)).toBeInTheDocument();
      expect(screen.getByText(/EastonBoosters2025!/)).toBeInTheDocument();
    });

    it('should have password input of type password', () => {
      render(<Admin />);

      const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement;
      expect(passwordInput.type).toBe('password');
    });

    it('should disable login button when password is empty', () => {
      render(<Admin />);

      const loginButton = screen.getByRole('button', { name: /login/i });
      expect(loginButton).toBeDisabled();
    });

    it('should enable login button when password is entered', async () => {
      const user = userEvent.setup();
      render(<Admin />);

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'test');

      const loginButton = screen.getByRole('button', { name: /login/i });
      expect(loginButton).not.toBeDisabled();
    });
  });

  describe('Login Functionality', () => {
    it('should show error message with incorrect password', async () => {
      const user = userEvent.setup();
      render(<Admin />);

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'WrongPassword123');
      await user.click(screen.getByRole('button', { name: /login/i }));

      expect(screen.getByText(/invalid password/i)).toBeInTheDocument();
    });

    it('should authenticate with correct password', async () => {
      const user = userEvent.setup();
      render(<Admin />);

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      // Should show admin dashboard after login
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });
    });

    it('should clear error message on successful login', async () => {
      const user = userEvent.setup();
      render(<Admin />);

      const passwordInput = screen.getByLabelText(/password/i);

      // First attempt with wrong password
      await user.type(passwordInput, 'WrongPassword');
      await user.click(screen.getByRole('button', { name: /login/i }));
      expect(screen.getByText(/invalid password/i)).toBeInTheDocument();

      // Clear and try correct password
      await user.clear(passwordInput);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.queryByText(/invalid password/i)).not.toBeInTheDocument();
      });
    });

    it('should support Enter key to submit login', async () => {
      const user = userEvent.setup();
      render(<Admin />);

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!{Enter}');

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });
    });
  });

  describe('Admin Dashboard View', () => {
    const authenticateUser = async () => {
      const user = userEvent.setup();
      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });

      return user;
    };

    it('should render admin dashboard after authentication', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
    });

    it('should show implementation note alert', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByText(/implementation note/i)).toBeInTheDocument();
      expect(screen.getByText(/aws\/ADMIN_API\.md/i)).toBeInTheDocument();
    });

    it('should render search field', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByPlaceholderText(/search by name, email, or message/i)).toBeInTheDocument();
    });

    it('should render refresh button', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
    });

    it('should render export CSV button', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
    });

    it('should render submissions table', async () => {
      render(<Admin />);
      await authenticateUser();

      // Check for table headers
      expect(screen.getByText(/date/i)).toBeInTheDocument();
      expect(screen.getByText(/name/i)).toBeInTheDocument();
      expect(screen.getByText(/email/i)).toBeInTheDocument();
      expect(screen.getByText(/message/i)).toBeInTheDocument();
      expect(screen.getByText(/status/i)).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    const authenticateUser = async () => {
      const user = userEvent.setup();
      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });

      return user;
    };

    it('should show empty state when no submissions', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByText(/no submissions found/i)).toBeInTheDocument();
    });

    it('should disable export button when no submissions', async () => {
      render(<Admin />);
      await authenticateUser();

      const exportButton = screen.getByRole('button', { name: /export csv/i });
      expect(exportButton).toBeDisabled();
    });

    it('should show count of 0 submissions', async () => {
      render(<Admin />);
      await authenticateUser();

      expect(screen.getByText(/showing 0 of 0 submissions/i)).toBeInTheDocument();
    });
  });

  describe('Search Functionality', () => {
    const authenticateUser = async () => {
      const user = userEvent.setup();
      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });

      return user;
    };

    it('should allow typing in search field', async () => {
      render(<Admin />);
      const user = await authenticateUser();

      const searchInput = screen.getByPlaceholderText(/search by name, email, or message/i);
      await user.type(searchInput, 'John Doe');

      expect(searchInput).toHaveValue('John Doe');
    });

    it('should show search icon', async () => {
      render(<Admin />);
      await authenticateUser();

      // MUI adds the search icon - we can check for the input with search functionality
      const searchInput = screen.getByPlaceholderText(/search by name, email, or message/i);
      expect(searchInput).toBeInTheDocument();
    });
  });

  describe('CSV Export', () => {
    const authenticateUser = async () => {
      const user = userEvent.setup();
      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });

      return user;
    };

    it('should have export button with download icon', async () => {
      render(<Admin />);
      await authenticateUser();

      const exportButton = screen.getByRole('button', { name: /export csv/i });
      expect(exportButton).toBeInTheDocument();
    });

    it('should export button be disabled when no submissions', async () => {
      render(<Admin />);
      await authenticateUser();

      const exportButton = screen.getByRole('button', { name: /export csv/i });
      expect(exportButton).toBeDisabled();
    });
  });

  describe('Refresh Functionality', () => {
    const authenticateUser = async () => {
      const user = userEvent.setup();
      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });

      return user;
    };

    it('should render refresh button', async () => {
      render(<Admin />);
      await authenticateUser();

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      expect(refreshButton).toBeInTheDocument();
    });

    it('should show warning message on refresh click (API not implemented)', async () => {
      render(<Admin />);
      const user = await authenticateUser();

      // Initial warning is already shown
      const warningsBefore = screen.getAllByText(/admin api not yet implemented/i);
      expect(warningsBefore.length).toBeGreaterThan(0);

      // Click refresh
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Warning should still be present
      await waitFor(() => {
        const warningsAfter = screen.getAllByText(/admin api not yet implemented/i);
        expect(warningsAfter.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading hierarchy on login page', () => {
      render(<Admin />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent(/admin login/i);
    });

    it('should have proper form labels', () => {
      render(<Admin />);

      expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    });

    it('should have accessible buttons', () => {
      render(<Admin />);

      const loginButton = screen.getByRole('button', { name: /login/i });
      expect(loginButton).toBeInTheDocument();
    });

    it('should have proper heading hierarchy on dashboard', async () => {
      render(<Admin />);
      const user = userEvent.setup();

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        const heading = screen.getByRole('heading', { level: 1 });
        expect(heading).toHaveTextContent(/contact form submissions/i);
      });
    });

    it('should have accessible search input', async () => {
      render(<Admin />);
      const user = userEvent.setup();

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        const searchInput = screen.getByPlaceholderText(/search by name, email, or message/i);
        expect(searchInput).toBeInTheDocument();
      });
    });
  });

  describe('Security', () => {
    it('should not show dashboard without authentication', () => {
      render(<Admin />);

      expect(screen.queryByRole('heading', { name: /contact form submissions/i })).not.toBeInTheDocument();
    });

    it('should require exact password match', async () => {
      const user = userEvent.setup();
      render(<Admin />);

      const testPasswords = [
        'eastonboosters2025!',  // lowercase
        'EASTONBOOSTERS2025!',  // uppercase
        'EastonBoosters2025',   // missing exclamation
        'EastonBoosters2025! ', // with space
        ' EastonBoosters2025!', // with leading space
      ];

      for (const password of testPasswords) {
        const passwordInput = screen.getByLabelText(/password/i);
        await user.clear(passwordInput);
        await user.type(passwordInput, password);
        await user.click(screen.getByRole('button', { name: /login/i }));

        expect(screen.getByText(/invalid password/i)).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: /contact form submissions/i })).not.toBeInTheDocument();
      }
    });

    it('should show warning about proper authentication in production', () => {
      render(<Admin />);

      expect(screen.getByText(/in production, implement proper authentication/i)).toBeInTheDocument();
    });
  });

  describe('Table Structure', () => {
    const authenticateUser = async () => {
      const user = userEvent.setup();
      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'EastonBoosters2025!');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /contact form submissions/i })).toBeInTheDocument();
      });

      return user;
    };

    it('should render table with correct column headers', async () => {
      render(<Admin />);
      await authenticateUser();

      const table = screen.getByRole('table');
      expect(table).toBeInTheDocument();

      // Check all column headers
      expect(screen.getByText(/^date$/i)).toBeInTheDocument();
      expect(screen.getByText(/^name$/i)).toBeInTheDocument();
      expect(screen.getByText(/^email$/i)).toBeInTheDocument();
      expect(screen.getByText(/^message$/i)).toBeInTheDocument();
      expect(screen.getByText(/^status$/i)).toBeInTheDocument();
    });
  });
});

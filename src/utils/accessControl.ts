import { UserRole } from '../types/jewelry';

const ADMIN_EMAILS = new Set([
  'charms.py23@gmail.com',
  'sthefalegre@gmail.com',
]);

const EMPLOYEE_EMAILS = new Set([
  'ildasosa47@gmail.com',
  'alegregranja@gmail.com',
]);

export function getUserRole(email: string | null | undefined): UserRole | null {
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail) return null;
  if (ADMIN_EMAILS.has(normalizedEmail)) return 'admin';
  if (EMPLOYEE_EMAILS.has(normalizedEmail)) return 'vendedor';
  return null;
}

export function getAccountLabel(email: string): string {
  switch (email.trim().toLowerCase()) {
    case 'charms.py23@gmail.com':
      return 'Administradora';
    case 'sthefalegre@gmail.com':
      return 'Dueña';
    default:
      return 'Empleada';
  }
}

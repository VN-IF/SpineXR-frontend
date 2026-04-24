import type { UserOut } from '@/types/api';

export const mockUser: UserOut = {
  id: 'user-1',
  email: 'doctor@spinexr.com',
  full_name: 'Dr. Jane Smith',
  role: 'doctor',
  is_active: true,
  created_at: '2024-01-15T08:00:00Z',
};

export const mockAdminUser: UserOut = {
  id: 'user-2',
  email: 'admin@spinexr.com',
  full_name: 'Admin User',
  role: 'admin',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
};

export const MOCK_PASSWORD = 'password123';

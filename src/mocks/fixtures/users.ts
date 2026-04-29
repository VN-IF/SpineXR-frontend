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

// Additional seeded users used by the admin user-management screen.
export const mockAdminUsers: UserOut[] = [
  mockAdminUser,
  mockUser,
  {
    id: 'user-3',
    email: 'dr.nguyen@spinexr.com',
    full_name: 'Dr. Nguyen Van A',
    role: 'doctor',
    is_active: true,
    created_at: '2024-02-01T09:30:00Z',
  },
  {
    id: 'user-4',
    email: 'dr.tran@spinexr.com',
    full_name: 'Dr. Tran Thi B',
    role: 'doctor',
    is_active: true,
    created_at: '2024-02-12T10:00:00Z',
  },
  {
    id: 'user-5',
    email: 'dr.le@spinexr.com',
    full_name: 'Dr. Le Van C',
    role: 'doctor',
    is_active: false,
    created_at: '2024-03-05T11:15:00Z',
  },
  {
    id: 'user-6',
    email: 'admin2@spinexr.com',
    full_name: 'Second Admin',
    role: 'admin',
    is_active: true,
    created_at: '2024-03-20T14:00:00Z',
  },
  {
    id: 'user-7',
    email: 'dr.pham@spinexr.com',
    full_name: 'Dr. Pham Thi D',
    role: 'doctor',
    is_active: true,
    created_at: '2024-04-10T08:45:00Z',
  },
];

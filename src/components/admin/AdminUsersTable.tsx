'use client';

import { ChevronDownIcon } from '@heroicons/react/20/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormattedDate } from '@/components/ui/formatted-date';
import type { UserOut, UserRole } from '@/types/api';

interface AdminUsersTableProps {
  users: UserOut[];
  currentUserId: string;
  busyUserId: string | null;
  onRoleChange: (user: UserOut, nextRole: UserRole) => void;
  onActivate: (user: UserOut) => void;
  onDeactivate: (user: UserOut) => void;
}

export function AdminUsersTable({
  users,
  currentUserId,
  busyUserId,
  onRoleChange,
  onActivate,
  onDeactivate,
}: AdminUsersTableProps) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <Th>Email</Th>
              <Th>Full name</Th>
              <Th>Role</Th>
              <Th>Created at</Th>
              <Th>Status</Th>
              <Th align="right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              const isBusy = busyUserId === user.id;

              return (
                <tr key={user.id} className="transition-colors hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">{user.email}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {user.full_name ?? <span className="italic text-slate-400">—</span>}
                  </td>
                  <td className="px-6 py-4">
                    <RoleSelect
                      value={user.role}
                      disabled={isSelf || isBusy}
                      onChange={(nextRole) => {
                        if (nextRole !== user.role) onRoleChange(user, nextRole);
                      }}
                    />
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    <FormattedDate iso={user.created_at} />
                  </td>
                  <td className="px-6 py-4">
                    {user.is_active ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="neutral">Inactive</Badge>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {user.is_active ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isSelf}
                        loading={isBusy}
                        onClick={() => onDeactivate(user)}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={isBusy}
                        onClick={() => onActivate(user)}
                      >
                        Activate
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Th({
  children,
  align = 'left',
}: {
  children: React.ReactNode;
  align?: 'left' | 'right';
}) {
  return (
    <th
      className={`px-6 py-3 text-${align} text-xs font-semibold uppercase tracking-wider text-slate-500`}
    >
      {children}
    </th>
  );
}

function RoleSelect({
  value,
  disabled,
  onChange,
}: {
  value: UserRole;
  disabled: boolean;
  onChange: (next: UserRole) => void;
}) {
  return (
    <div className="relative inline-block">
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as UserRole)}
        aria-label="Update role"
        className="h-8 appearance-none rounded border border-slate-300 bg-white py-1 pl-3 pr-8 text-xs text-slate-900 transition-colors hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="doctor">Doctor</option>
        <option value="admin">Admin</option>
      </select>
      <ChevronDownIcon
        className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
    </div>
  );
}

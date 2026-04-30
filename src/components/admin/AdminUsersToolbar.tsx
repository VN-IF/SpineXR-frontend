'use client';

import { ChevronDownIcon, FunnelIcon, PlusIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import type { UserRole } from '@/types/api';

export type RoleFilter = UserRole | '';
export type ActiveFilter = 'true' | 'false' | '';

const ROLE_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: '', label: 'All roles' },
  { value: 'doctor', label: 'Doctor' },
  { value: 'admin', label: 'Admin' },
];

const ACTIVE_OPTIONS: { value: ActiveFilter; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

interface AdminUsersToolbarProps {
  role: RoleFilter;
  isActive: ActiveFilter;
  onRoleChange: (value: RoleFilter) => void;
  onActiveChange: (value: ActiveFilter) => void;
  onInviteClick: () => void;
}

export function AdminUsersToolbar({
  role,
  isActive,
  onRoleChange,
  onActiveChange,
  onInviteClick,
}: AdminUsersToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Button
        id="invite-user-btn"
        variant="primary"
        size="md"
        leftIcon={<PlusIcon className="h-4 w-4" />}
        onClick={onInviteClick}
      >
        Invite user
      </Button>

      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        <FilterSelect
          id="role-filter"
          label="Filter by role"
          value={role}
          options={ROLE_OPTIONS}
          onChange={(v) => onRoleChange(v as RoleFilter)}
        />
        <FilterSelect
          id="active-filter"
          label="Filter by status"
          value={isActive}
          options={ACTIVE_OPTIONS}
          onChange={(v) => onActiveChange(v as ActiveFilter)}
        />
      </div>
    </div>
  );
}

interface FilterSelectProps {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

function FilterSelect({ id, label, value, options, onChange }: FilterSelectProps) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        <FunnelIcon className="h-4 w-4" />
      </div>
      <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
        <ChevronDownIcon className="h-4 w-4" />
      </div>
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full appearance-none rounded border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 transition-colors hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600 sm:w-auto"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

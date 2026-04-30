'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Pagination } from '@/components/dashboard/Pagination';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import type {
  AdminUserErrorCode,
  UserListResponse,
  UserOut,
  UserRole,
} from '@/types/api';
import { AdminUsersTable } from './AdminUsersTable';
import {
  AdminUsersToolbar,
  type ActiveFilter,
  type RoleFilter,
} from './AdminUsersToolbar';
import { ConfirmDialog } from './ConfirmDialog';
import { InviteUserModal } from './InviteUserModal';

const PAGE_SIZE = 20;

type PendingAction =
  | { kind: 'role'; user: UserOut; nextRole: UserRole }
  | { kind: 'deactivate'; user: UserOut }
  | { kind: 'activate'; user: UserOut };

function readParams(sp: URLSearchParams) {
  return {
    page: Math.max(1, parseInt(sp.get('page') ?? '1', 10)),
    role: (sp.get('role') ?? '') as RoleFilter,
    isActive: (sp.get('is_active') ?? '') as ActiveFilter,
  };
}

export function AdminUsersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user: currentUser } = useAuth();

  const { page, role, isActive } = readParams(searchParams);

  const [result, setResult] = useState<UserListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [actionRunning, setActionRunning] = useState(false);

  const fetchUsers = useCallback(async () => {
    abortRef.current = false;
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listUsers({
        page,
        page_size: PAGE_SIZE,
        role: role || undefined,
        is_active: isActive === '' ? undefined : isActive === 'true',
      });
      if (!abortRef.current) {
        const totalPages = Math.ceil(data.total / PAGE_SIZE);
        if (data.total > 0 && page > totalPages) {
          const params = new URLSearchParams(searchParams.toString());
          params.set('page', String(totalPages));
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
          return;
        }
        setResult(data);
      }
    } catch {
      if (!abortRef.current) setError('Failed to load users.');
    } finally {
      if (!abortRef.current) setLoading(false);
    }
  }, [page, role, isActive, router, pathname, searchParams]);

  useEffect(() => {
    void fetchUsers();
    return () => {
      abortRef.current = true;
    };
  }, [fetchUsers]);

  const pushParams = useCallback(
    (overrides: Record<string, string | number | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(overrides)) {
        if (val === undefined || val === '') params.delete(key);
        else params.set(key, String(val));
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  // ── Action handlers ────────────────────────────────────────────────────────

  function handleAdminUserError(err: unknown): boolean {
    if (!axios.isAxiosError(err)) return false;
    const status = err.response?.status;
    const code = err.response?.data?.error_code as AdminUserErrorCode | undefined;
    if (status === 404) {
      toast.error('User not found (may have been deleted).');
      return true;
    }
    switch (code) {
      case 'LAST_ADMIN':
        toast.error('Cannot demote or deactivate the last active admin.');
        return true;
      case 'CANNOT_MODIFY_SELF_ROLE':
        toast.error('You cannot change your own role.');
        return true;
      case 'CANNOT_DEACTIVATE_SELF':
        toast.error('You cannot deactivate yourself.');
        return true;
    }
    return false;
  }

  async function runPending() {
    if (!pending) return;
    setActionRunning(true);
    setBusyUserId(pending.user.id);
    try {
      if (pending.kind === 'role') {
        await adminApi.updateUserRole(pending.user.id, pending.nextRole);
        toast.success(`Role updated for ${pending.user.email}`);
      } else if (pending.kind === 'deactivate') {
        await adminApi.deactivateUser(pending.user.id);
        toast.success(`Deactivated ${pending.user.email}`);
      } else {
        await adminApi.activateUser(pending.user.id);
        toast.success(`Activated ${pending.user.email}`);
      }
      setPending(null);
      await fetchUsers();
    } catch (err) {
      if (!handleAdminUserError(err)) {
        toast.error('Something went wrong. Please try again.');
      }
    } finally {
      setActionRunning(false);
      setBusyUserId(null);
    }
  }

  // ── Activate runs without a confirm dialog (low-risk) ──────────────────────

  async function activateImmediately(user: UserOut) {
    setBusyUserId(user.id);
    try {
      await adminApi.activateUser(user.id);
      toast.success(`Activated ${user.email}`);
      await fetchUsers();
    } catch (err) {
      if (!handleAdminUserError(err)) {
        toast.error('Something went wrong. Please try again.');
      }
    } finally {
      setBusyUserId(null);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const items = result?.items ?? [];
  const isEmpty = !loading && !error && items.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <AdminUsersToolbar
        role={role}
        isActive={isActive}
        onRoleChange={(value) => pushParams({ role: value, page: 1 })}
        onActiveChange={(value) => pushParams({ is_active: value, page: 1 })}
        onInviteClick={() => setInviteOpen(true)}
      />

      {loading && (
        <Card className="flex items-center justify-center py-16">
          <Spinner size="lg" />
        </Card>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-status-danger-light bg-status-danger-light px-4 py-3 text-sm text-status-danger-text">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {isEmpty ? (
            <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <p className="text-sm font-medium text-slate-700">No users found</p>
              <p className="text-xs text-slate-500">
                Try clearing the filters or invite a new user.
              </p>
            </Card>
          ) : (
            <AdminUsersTable
              users={items}
              currentUserId={currentUser?.id ?? ''}
              busyUserId={busyUserId}
              onRoleChange={(user, nextRole) =>
                setPending({ kind: 'role', user, nextRole })
              }
              onDeactivate={(user) => setPending({ kind: 'deactivate', user })}
              onActivate={(user) => void activateImmediately(user)}
            />
          )}

          {result && result.total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={result.total}
              onPageChange={(p) => pushParams({ page: p })}
              itemLabel="users"
            />
          )}
        </>
      )}

      <InviteUserModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={() => void fetchUsers()}
      />

      <ConfirmDialog
        open={pending?.kind === 'role'}
        title="Change role?"
        description={
          pending?.kind === 'role'
            ? `Change role for ${pending.user.email} to ${pending.nextRole}?`
            : ''
        }
        confirmLabel="Change role"
        loading={actionRunning}
        onConfirm={() => void runPending()}
        onCancel={() => setPending(null)}
      />

      <ConfirmDialog
        open={pending?.kind === 'deactivate'}
        title="Deactivate user?"
        description={
          pending?.kind === 'deactivate'
            ? `Deactivate ${pending.user.email}? They will no longer be able to sign in.`
            : ''
        }
        confirmLabel="Deactivate"
        variant="danger"
        loading={actionRunning}
        onConfirm={() => void runPending()}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

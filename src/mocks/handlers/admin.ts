import { http, HttpResponse } from 'msw';
import type { AuditLogListResponse, AuditLogOut, UserListResponse, UserOut, UserRole } from '@/types/api';
import { mockAdminUsers } from '../fixtures/users';
import { mockAuditLogs } from '../fixtures/audit-logs';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

// Mutable in-memory stores so admin actions feel real during a session.
const usersStore: UserOut[] = [...mockAdminUsers];
const auditLogsStore: AuditLogOut[] = [...mockAuditLogs];

let nextUserId = usersStore.length + 1;
let nextAuditId = auditLogsStore.length + 1;

const CURRENT_ADMIN_ID = 'user-2';

function clampPageSize(raw: string | null): number {
  const parsed = Number(raw ?? DEFAULT_PAGE_SIZE);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_PAGE_SIZE;
  return Math.min(Math.floor(parsed), MAX_PAGE_SIZE);
}

function activeAdminCount(excludingId?: string): number {
  return usersStore.filter(
    (u) => u.role === 'admin' && u.is_active && u.id !== excludingId,
  ).length;
}

function logAudit(action: string, resourceId: string, metadata: Record<string, unknown> | null) {
  const entry: AuditLogOut = {
    id: `audit-${nextAuditId++}`,
    user_id: CURRENT_ADMIN_ID,
    action,
    resource_id: resourceId,
    metadata,
    created_at: new Date().toISOString(),
  };
  auditLogsStore.unshift(entry);
}

export const adminHandlers = [
  // ── List users ──────────────────────────────────────────────────────────────
  http.get(`${BASE}/v1/admin/users`, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const pageSize = clampPageSize(url.searchParams.get('page_size'));
    const role = url.searchParams.get('role') as UserRole | null;
    const isActiveParam = url.searchParams.get('is_active');

    let filtered = [...usersStore];
    if (role === 'doctor' || role === 'admin') {
      filtered = filtered.filter((u) => u.role === role);
    }
    if (isActiveParam === 'true') {
      filtered = filtered.filter((u) => u.is_active);
    } else if (isActiveParam === 'false') {
      filtered = filtered.filter((u) => !u.is_active);
    }

    filtered.sort((a, b) => b.created_at.localeCompare(a.created_at));

    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    const response: UserListResponse = {
      items,
      total: filtered.length,
      page,
      page_size: pageSize,
    };
    return HttpResponse.json(response);
  }),

  // ── Get user detail ─────────────────────────────────────────────────────────
  http.get(`${BASE}/v1/admin/users/:id`, async ({ params }) => {
    await delay(200);
    const found = usersStore.find((u) => u.id === params.id);
    if (!found) {
      return HttpResponse.json({ detail: 'User not found' }, { status: 404 });
    }
    return HttpResponse.json(found);
  }),

  // ── Invite user ─────────────────────────────────────────────────────────────
  http.post(`${BASE}/v1/admin/users`, async ({ request }) => {
    await delay(450);
    const body = (await request.json()) as { email?: string; full_name?: string };
    const email = body.email?.trim().toLowerCase() ?? '';
    const fullName = body.full_name?.trim() ?? '';

    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !fullName) {
      return HttpResponse.json(
        { detail: 'Invalid email or full name' },
        { status: 422 },
      );
    }

    if (usersStore.some((u) => u.email.toLowerCase() === email)) {
      return HttpResponse.json(
        { error_code: 'EMAIL_TAKEN', message: 'Email already in use.' },
        { status: 409 },
      );
    }

    const now = new Date().toISOString();
    const created: UserOut = {
      id: `user-${nextUserId++}`,
      email,
      full_name: fullName,
      role: 'doctor',
      is_active: true,
      created_at: now,
    };
    usersStore.unshift(created);
    logAudit('ACTION_USER_INVITE', created.id, { email });
    return HttpResponse.json(created, { status: 201 });
  }),

  // ── Update role ─────────────────────────────────────────────────────────────
  http.patch(`${BASE}/v1/admin/users/:id/role`, async ({ params, request }) => {
    await delay(350);
    const target = usersStore.find((u) => u.id === params.id);
    if (!target) {
      return HttpResponse.json({ detail: 'User not found' }, { status: 404 });
    }

    const body = (await request.json()) as { role?: UserRole };
    if (body.role !== 'doctor' && body.role !== 'admin') {
      return HttpResponse.json({ detail: 'Invalid role' }, { status: 422 });
    }

    if (target.id === CURRENT_ADMIN_ID) {
      return HttpResponse.json(
        {
          error_code: 'CANNOT_MODIFY_SELF_ROLE',
          message: 'You cannot change your own role.',
        },
        { status: 400 },
      );
    }

    if (
      target.role === 'admin' &&
      body.role === 'doctor' &&
      activeAdminCount(target.id) === 0
    ) {
      return HttpResponse.json(
        {
          error_code: 'LAST_ADMIN',
          message: 'Cannot demote the last active admin.',
        },
        { status: 400 },
      );
    }

    const previousRole = target.role;
    target.role = body.role;
    logAudit('ACTION_USER_ROLE_UPDATE', target.id, {
      from: previousRole,
      to: body.role,
    });
    return HttpResponse.json(target);
  }),

  // ── Deactivate ──────────────────────────────────────────────────────────────
  http.patch(`${BASE}/v1/admin/users/:id/deactivate`, async ({ params }) => {
    await delay(350);
    const target = usersStore.find((u) => u.id === params.id);
    if (!target) {
      return HttpResponse.json({ detail: 'User not found' }, { status: 404 });
    }

    if (target.id === CURRENT_ADMIN_ID) {
      return HttpResponse.json(
        {
          error_code: 'CANNOT_DEACTIVATE_SELF',
          message: 'You cannot deactivate yourself.',
        },
        { status: 400 },
      );
    }

    if (target.role === 'admin' && target.is_active && activeAdminCount(target.id) === 0) {
      return HttpResponse.json(
        {
          error_code: 'LAST_ADMIN',
          message: 'Cannot deactivate the last active admin.',
        },
        { status: 400 },
      );
    }

    target.is_active = false;
    logAudit('ACTION_USER_DEACTIVATE', target.id, null);
    return HttpResponse.json(target);
  }),

  // ── Activate ────────────────────────────────────────────────────────────────
  http.patch(`${BASE}/v1/admin/users/:id/activate`, async ({ params }) => {
    await delay(350);
    const target = usersStore.find((u) => u.id === params.id);
    if (!target) {
      return HttpResponse.json({ detail: 'User not found' }, { status: 404 });
    }
    target.is_active = true;
    logAudit('ACTION_USER_ACTIVATE', target.id, null);
    return HttpResponse.json(target);
  }),

  // ── List audit logs ─────────────────────────────────────────────────────────
  http.get(`${BASE}/v1/admin/audit-logs`, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const pageSize = clampPageSize(url.searchParams.get('page_size'));

    const sorted = [...auditLogsStore].sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
    const start = (page - 1) * pageSize;
    const items = sorted.slice(start, start + pageSize);

    const response: AuditLogListResponse = {
      items,
      total: sorted.length,
      page,
      page_size: pageSize,
    };
    return HttpResponse.json(response);
  }),
];

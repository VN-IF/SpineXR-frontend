'use client';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { FormattedDateTime } from '@/components/ui/formatted-date';
import type { AuditLogOut } from '@/types/api';

const ACTION_LABELS: Record<string, string> = {
  ACTION_USER_INVITE: 'User invited',
  ACTION_USER_ROLE_UPDATE: 'Role updated',
  ACTION_USER_DEACTIVATE: 'User deactivated',
  ACTION_USER_ACTIVATE: 'User activated',
};

function formatMetadata(metadata: Record<string, unknown> | null): string {
  if (!metadata || Object.keys(metadata).length === 0) return '—';
  if (typeof metadata.from === 'string' && typeof metadata.to === 'string') {
    return `${metadata.from} → ${metadata.to}`;
  }
  return Object.entries(metadata)
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(', ');
}

export function AuditLogsTable({ logs }: { logs: AuditLogOut[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <Th>Time</Th>
              <Th>Admin</Th>
              <Th>Action</Th>
              <Th>Resource ID</Th>
              <Th>Details</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id} className="transition-colors hover:bg-slate-50">
                <td className="px-6 py-4 text-slate-600">
                  <FormattedDateTime iso={log.created_at} />
                </td>
                <td className="px-6 py-4 font-mono text-xs text-slate-500">
                  {log.user_id}
                </td>
                <td className="px-6 py-4">
                  <Badge variant="info">
                    {ACTION_LABELS[log.action] ?? log.action}
                  </Badge>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-slate-500">
                  {log.resource_id ?? '—'}
                </td>
                <td className="px-6 py-4 text-slate-600">
                  {formatMetadata(log.metadata)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
      {children}
    </th>
  );
}

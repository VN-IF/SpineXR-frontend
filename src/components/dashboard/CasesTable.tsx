import Link from 'next/link';
import { EyeIcon } from '@heroicons/react/20/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { CaseOut } from '@/types/api';

// ── Format helpers ────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: CaseOut['status'] }) {
  if (status === 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-status-info-light px-2.5 py-0.5 text-xs font-medium text-status-info-text">
        <span
          className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-status-info"
          aria-hidden="true"
        />
        Đang mở
      </span>
    );
  }

  return (
    <Badge variant="success">Hoàn thành</Badge>
  );
}

// ── Table ─────────────────────────────────────────────────────────────────────

interface CasesTableProps {
  cases: CaseOut[];
}

export function CasesTable({ cases }: CasesTableProps) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Mã ca
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Ngày tạo
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Số ảnh
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Trạng thái
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                Hành động
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.map((c) => (
              <tr
                key={c.id}
                className="group transition-colors hover:bg-slate-50"
              >
                <td className="px-6 py-4 font-medium text-slate-900">
                  {c.patient_code ?? (
                    <span className="text-slate-400 italic">Chưa có mã</span>
                  )}
                </td>
                <td className="px-6 py-4 text-slate-600">
                  {formatDate(c.created_at)}
                </td>
                <td className="px-6 py-4 text-slate-600">
                  {c.upload_count}
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-6 py-4 text-right">
                  <Link href={`/cases/${c.id}`} id={`view-case-${c.id}`}>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<EyeIcon className="h-3.5 w-3.5" />}
                    >
                      Xem
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

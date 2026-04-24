import { Card } from '@/components/ui/card';

const COLUMN_WIDTHS = ['w-32', 'w-40', 'w-16', 'w-24', 'w-20'];

function SkeletonCell({ className }: { className?: string }) {
  return (
    <td className="px-6 py-4">
      <div className={`skeleton h-4 ${className ?? 'w-full'}`} />
    </td>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-slate-100 last:border-0">
      {COLUMN_WIDTHS.map((w, i) => (
        <SkeletonCell key={i} className={`h-4 ${w}`} />
      ))}
    </tr>
  );
}

export function CasesTableSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {['Case ID', 'Created at', 'Image count', 'Status', 'Action'].map((col) => (
                <th
                  key={col}
                  className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }, (_, i) => (
              <SkeletonRow key={i} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

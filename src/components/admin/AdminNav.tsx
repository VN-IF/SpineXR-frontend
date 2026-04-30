'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardDocumentListIcon, UsersIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/admin/users', label: 'Users', Icon: UsersIcon },
  { href: '/admin/audit-logs', label: 'Audit logs', Icon: ClipboardDocumentListIcon },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin sections"
      className="flex gap-1 border-b border-slate-200"
    >
      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
              active
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900',
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

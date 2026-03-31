'use client';

import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { cn } from '@/lib/utils';

interface TabItem {
  label: string;
  content: React.ReactNode;
  disabled?: boolean;
}

interface TabsProps {
  items: TabItem[];
  /** Controlled: set together with onChange */
  selectedIndex?: number;
  /** Uncontrolled default */
  defaultIndex?: number;
  onChange?: (index: number) => void;
  className?: string;
}

export function Tabs({ items, selectedIndex, defaultIndex = 0, onChange, className }: TabsProps) {
  return (
    <TabGroup
      selectedIndex={selectedIndex}
      defaultIndex={defaultIndex}
      onChange={onChange}
      className={cn('w-full', className)}
    >
      {/* Tab bar */}
      <TabList className="flex border-b border-slate-200">
        {items.map((item) => (
          <Tab
            key={item.label}
            disabled={item.disabled}
            className={({ selected }: { selected: boolean }) =>
              cn(
                'px-4 py-2.5 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-600',
                'disabled:pointer-events-none disabled:opacity-40',
                selected
                  ? 'border-b-2 border-primary-600 text-primary-600'
                  : 'border-b-2 border-transparent text-slate-500 hover:text-slate-700'
              )
            }
          >
            {item.label}
          </Tab>
        ))}
      </TabList>

      {/* Panels */}
      <TabPanels className="mt-4">
        {items.map((item) => (
          <TabPanel key={item.label} className="focus-visible:outline-none">
            {item.content}
          </TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
}

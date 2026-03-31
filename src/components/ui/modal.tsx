'use client';

import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeMap: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: ModalSize;
  className?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  className,
  children,
}: ModalProps) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      {/* Backdrop */}
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition duration-200 ease-out data-[closed]:opacity-0"
      />

      {/* Centering container */}
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel
          transition
          className={cn(
            'relative w-full rounded-xl bg-white shadow-modal',
            'transition duration-200 ease-out data-[closed]:scale-95 data-[closed]:opacity-0',
            sizeMap[size],
            className
          )}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute right-4 top-4 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
          >
            <XMarkIcon className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Header */}
          {(title || description) && (
            <div className="border-b border-slate-200 px-6 pb-4 pt-6 pr-12">
              {title && (
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {title}
                </DialogTitle>
              )}
              {description && (
                <p className="mt-1 text-sm text-slate-500">{description}</p>
              )}
            </div>
          )}

          {/* Content */}
          <div className={cn('px-6 py-4', !title && !description && 'pt-6 pr-12')}>
            {children}
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}

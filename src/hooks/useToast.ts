import { toast } from '@/lib/toast';

/**
 * Returns the imperative toast API — call from any component.
 *
 * @example
 * const toast = useToast();
 * toast.success('Saved successfully');
 * toast.error('An error occurred');
 */
export function useToast() {
  return toast;
}

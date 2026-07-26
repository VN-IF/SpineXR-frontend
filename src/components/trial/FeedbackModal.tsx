'use client';

import { useState } from 'react';
import { CheckCircleIcon, ExclamationTriangleIcon, StarIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import type { TrialTranslator } from '@/lib/i18n/trial';
import { trialApi } from '@/lib/api/index';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  t: TrialTranslator;
}

export function FeedbackModal({ open, onClose, t }: FeedbackModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setRating(0);
    setComment('');
    setSubmitting(false);
    setDone(false);
    setError(null);
  }

  function handleClose() {
    onClose();
    // Reset after the close transition so the form is fresh next open.
    setTimeout(reset, 200);
  }

  async function submit() {
    if (rating < 1) return;
    setSubmitting(true);
    setError(null);
    try {
      await trialApi.feedback(rating, comment.trim() || null);
      setDone(true);
    } catch {
      setError(t('feedbackError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title={t('feedbackTitle')} size="md">
      {done ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <CheckCircleIcon className="h-12 w-12 text-status-success" aria-hidden="true" />
          <p className="text-sm text-slate-700">{t('feedbackSuccess')}</p>
          <Button onClick={handleClose}>{t('close')}</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Rating */}
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">{t('feedbackRatingLabel')}</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n}`}
                  className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
                >
                  <StarIcon
                    className={`h-7 w-7 ${n <= rating ? 'text-status-warning' : 'text-slate-300'}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Comment */}
          <div className="flex flex-col gap-1">
            <label htmlFor="feedback-comment" className="text-sm font-medium text-slate-700">
              {t('feedbackCommentLabel')}
            </label>
            <textarea
              id="feedback-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder={t('feedbackCommentPlaceholder')}
              className="resize-none rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600"
            />
          </div>

          {/* PII warning */}
          <div className="flex items-start gap-2 rounded-md border border-status-warning bg-status-warning-light px-3 py-2 text-[11px] text-status-warning-text">
            <ExclamationTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('feedbackPiiWarning')}</span>
          </div>

          {error && <p className="text-xs text-status-danger">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={handleClose}>
              {t('deidCancel')}
            </Button>
            <Button onClick={submit} loading={submitting} disabled={rating < 1}>
              {t('feedbackSubmit')}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

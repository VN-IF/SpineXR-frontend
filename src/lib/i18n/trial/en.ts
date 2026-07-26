// English message catalogue for the Phase-1 trial flow.
// This file is the source of truth for the key set — `vi` and `fr` must
// implement `Record<TrialMessageKey, string>`.

export const en = {
  // Workspace shell
  workspaceTitle: 'Spine X-ray Trial',
  workspaceSubtitle: 'Upload a spine X-ray for AI-assisted screening.',
  languageLabel: 'Language',
  newImage: 'New image',

  // Disclaimer (spec §1.3 — always visible, cannot be hidden)
  disclaimer:
    'All SpineXR results are for reference support only and do not replace a clinician’s diagnosis. The clinician is responsible for reviewing and confirming every result before making any clinical decision.',

  // Upload
  uploadTitle: 'Select an X-ray image',
  uploadPrompt: 'Drag an image here, or',
  uploadChoose: 'Choose image',
  uploadFormats: 'JPEG or PNG only, up to 50 MB. DICOM is not accepted.',
  uploadDeidNotice:
    'Images are de-identified in your browser before analysis — patient data never leaves this device un-redacted.',

  // De-id editor
  deidTitle: 'Remove patient information',
  deidInstructions:
    'Drag a box over any burned-in text (name, ID, date of birth) to black it out. Boxes are permanently redacted before upload.',
  deidWarning:
    'Nothing is detected automatically. Check the WHOLE image and black out every piece of patient-identifying text before analyzing.',
  deidClear: 'Clear boxes',
  deidConfirm: 'Redact & analyze',
  deidSkip: 'Nothing to redact — analyze',
  deidCancel: 'Cancel',
  deidBoxes: 'redaction box(es)',
  deidClickToRemove: 'Click a box to remove it.',

  // File validation errors
  errDicom: 'DICOM files are not accepted. Please export a JPEG or PNG first.',
  errUnsupported: 'Unsupported file. Please choose a JPEG or PNG image.',
  errTooLarge: 'Image exceeds the 50 MB limit.',
  errRead: 'Could not read the image file.',

  // Inference
  analyzing: 'Analysing image…',
  errDeidIncident:
    'The image was rejected because possible patient information was detected. Please redact it and try again.',
  errTimeout: 'The AI service timed out. Please try again.',
  errInference: 'AI analysis failed. Please try again.',
  errInferGeneric: 'Something went wrong during analysis. Please try again.',
  retry: 'Retry',

  // Result tabs
  tabFindings: 'Findings',
  tabChat: 'Chat',
  tabReport: 'Report',

  // Findings / detections
  noFindings: 'No abnormalities detected.',
  lowConfidenceWarning: 'Low confidence — please review carefully.',

  // Chat
  chatPlaceholder: 'Ask about these findings…',
  chatSend: 'Send',
  chatEmpty: 'Ask the assistant about the findings.',
  chatPiiWarning: 'Do not enter patient-identifying information (name, ID, phone…).',
  chatError: 'The assistant could not respond.',

  // Report
  reportGenerate: 'Generate draft report',
  reportGenerating: 'Generating…',
  reportRegenerate: 'Regenerate',
  reportEmpty: 'Generate a draft report from the findings.',
  reportVerdict: 'Assessment',
  reportCopy: 'Copy',
  reportCopied: 'Copied',
  reportExportPdf: 'Export PDF',
  reportExportWord: 'Export Word',
  reportError: 'Could not generate the report. Please try again.',
  reportDocTitle: 'SpineXR draft report',

  // Feedback
  feedbackTitle: 'Rate this trial',
  feedbackRatingLabel: 'How useful was the result?',
  feedbackCommentLabel: 'Comments (optional)',
  feedbackCommentPlaceholder: 'What worked well or could be better?',
  feedbackPiiWarning: 'Do not enter any patient information here.',
  feedbackSubmit: 'Submit feedback',
  feedbackSubmitting: 'Submitting…',
  feedbackSuccess: 'Thank you for your feedback!',
  feedbackError: 'Could not submit feedback. Please try again.',
  feedbackOpen: 'Give feedback',
  close: 'Close',
} as const;

export type TrialMessageKey = keyof typeof en;

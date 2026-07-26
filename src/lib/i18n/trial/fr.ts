import type { TrialMessageKey } from './en';

export const fr: Record<TrialMessageKey, string> = {
  workspaceTitle: 'Essai radiographie du rachis',
  workspaceSubtitle: 'Téléversez une radiographie du rachis pour un dépistage assisté par IA.',
  languageLabel: 'Langue',
  newImage: 'Nouvelle image',

  disclaimer:
    'Tous les résultats de SpineXR sont fournis à titre indicatif uniquement et ne remplacent pas le diagnostic d’un clinicien. Le clinicien est responsable de la vérification et de la confirmation de chaque résultat avant toute décision clinique.',

  uploadTitle: 'Sélectionner une radiographie',
  uploadPrompt: 'Glissez une image ici, ou',
  uploadChoose: 'Choisir une image',
  uploadFormats: 'JPEG ou PNG uniquement, jusqu’à 50 Mo. Le DICOM n’est pas accepté.',
  uploadDeidNotice:
    'Les images sont anonymisées dans votre navigateur avant l’analyse — les données patient ne quittent jamais cet appareil sans être masquées.',

  deidTitle: 'Supprimer les informations du patient',
  deidInstructions:
    'Dessinez un cadre sur tout texte incrusté (nom, identifiant, date de naissance) pour le masquer. Les cadres sont masqués définitivement avant le téléversement.',
  deidWarning:
    'Aucune détection automatique. Vérifiez TOUTE l’image et masquez toute information identifiant le patient avant d’analyser.',
  deidClear: 'Effacer les cadres',
  deidConfirm: 'Masquer et analyser',
  deidSkip: 'Rien à masquer — analyser',
  deidCancel: 'Annuler',
  deidBoxes: 'cadre(s) de masquage',
  deidClickToRemove: 'Cliquez sur un cadre pour le supprimer.',

  errDicom: 'Les fichiers DICOM ne sont pas acceptés. Exportez d’abord un JPEG ou un PNG.',
  errUnsupported: 'Fichier non pris en charge. Choisissez une image JPEG ou PNG.',
  errTooLarge: 'L’image dépasse la limite de 50 Mo.',
  errRead: 'Impossible de lire le fichier image.',

  analyzing: 'Analyse de l’image…',
  errDeidIncident:
    'L’image a été rejetée car des informations patient possibles ont été détectées. Masquez-les et réessayez.',
  errTimeout: 'Le service IA a expiré. Veuillez réessayer.',
  errInference: 'L’analyse IA a échoué. Veuillez réessayer.',
  errInferGeneric: 'Une erreur est survenue pendant l’analyse. Veuillez réessayer.',
  retry: 'Réessayer',

  tabFindings: 'Lésions',
  tabChat: 'Discussion',
  tabReport: 'Rapport',

  noFindings: 'Aucune anomalie détectée.',
  lowConfidenceWarning: 'Faible confiance — veuillez examiner attentivement.',

  chatPlaceholder: 'Posez une question sur ces lésions…',
  chatSend: 'Envoyer',
  chatEmpty: 'Interrogez l’assistant sur les lésions.',
  chatPiiWarning: 'N’entrez aucune information identifiant le patient (nom, identifiant, téléphone…).',
  chatError: 'L’assistant n’a pas pu répondre.',

  reportGenerate: 'Générer un rapport provisoire',
  reportGenerating: 'Génération…',
  reportRegenerate: 'Régénérer',
  reportEmpty: 'Générez un rapport provisoire à partir des lésions.',
  reportVerdict: 'Évaluation',
  reportCopy: 'Copier',
  reportCopied: 'Copié',
  reportExportPdf: 'Exporter en PDF',
  reportExportWord: 'Exporter en Word',
  reportError: 'Impossible de générer le rapport. Veuillez réessayer.',
  reportDocTitle: 'Rapport provisoire SpineXR',

  feedbackTitle: 'Évaluer cet essai',
  feedbackRatingLabel: 'Le résultat était-il utile ?',
  feedbackCommentLabel: 'Commentaires (facultatif)',
  feedbackCommentPlaceholder: 'Ce qui a bien fonctionné ou pourrait être amélioré ?',
  feedbackPiiWarning: 'N’entrez aucune information patient ici.',
  feedbackSubmit: 'Envoyer l’avis',
  feedbackSubmitting: 'Envoi…',
  feedbackSuccess: 'Merci pour votre retour !',
  feedbackError: 'Impossible d’envoyer l’avis. Veuillez réessayer.',
  feedbackOpen: 'Donner un avis',
  close: 'Fermer',
};

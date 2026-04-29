import { adminHandlers } from './handlers/admin';
import { authHandlers } from './handlers/auth';
import { casesHandlers } from './handlers/cases';
import { uploadsHandlers } from './handlers/uploads';
import { inferenceHandlers } from './handlers/inference';

export const handlers = [
  ...authHandlers,
  ...adminHandlers,
  ...casesHandlers,
  ...uploadsHandlers,
  ...inferenceHandlers,
];

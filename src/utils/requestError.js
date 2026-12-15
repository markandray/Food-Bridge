// Only messages authored by the application can pass through unchanged.
export class WorkflowError extends Error {}

// Keep Firebase diagnostics in developer logs and show actionable messages in the UI.
export function requestError(cause, fallback) {
  if (cause instanceof WorkflowError) return cause.message;
  switch (cause?.code) {
    case 'permission-denied':
      return 'Your account does not have access to this information.';
    case 'unauthenticated':
      return 'Please sign in again and retry.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Could not reach FoodBridge. Check your connection and try again.';
    default:
      return fallback;
  }
}

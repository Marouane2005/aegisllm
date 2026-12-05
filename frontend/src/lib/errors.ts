import { isAxiosError } from 'axios';

interface ValidationIssue {
  msg?: string;
  loc?: (string | number)[];
}

/**
 * Turn an API failure into one readable sentence.
 *
 * FastAPI sends `detail` as a string for HTTP errors and as a list of issues
 * for request validation (422). Rendering the list directly would crash React.
 */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return 'Could not reach the AegisLLM API. Check that the server is running.';

  const detail: unknown = error.response.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const issue = detail[0] as ValidationIssue;
    const field = issue.loc?.filter((part) => part !== 'body').join('.');
    const text = issue.msg?.replace(/^Value error, /, '') ?? 'Invalid value';
    return field ? `${field}: ${text}` : text;
  }
  if (error.response.status === 429) return 'Too many attempts. Wait a minute and try again.';
  return fallback;
}

export function statusOf(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

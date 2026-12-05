// What the gateway did to a request. One place for labels and colors, so the
// stat strip, the split bar and the badges agree.
//
// Allowed is the normal case and stays neutral; color marks an intervention.
// The four mark colors were checked for adjacent-pair separation (including
// color-vision deficiency); each always appears next to a text label and count.

export type Action = 'allowed' | 'rate_limited' | 'masked' | 'blocked';

export const ACTION_ORDER: Action[] = ['allowed', 'rate_limited', 'masked', 'blocked'];

export const ACTION_LABEL: Record<string, string> = {
  allowed: 'Allowed',
  masked: 'Masked',
  blocked: 'Blocked',
  rate_limited: 'Rate limited',
};

export const ACTION_DESCRIPTION: Record<Action, string> = {
  allowed: 'Forwarded unchanged',
  masked: 'Personal data masked, then forwarded',
  blocked: 'Prompt injection, not forwarded',
  rate_limited: 'Over the per-key limit, not forwarded',
};

/** Fill for data marks (bars, swatches). */
export const ACTION_MARK: Record<string, string> = {
  allowed: '#a7b0ad',
  rate_limited: '#40669f',
  masked: '#c98d14',
  blocked: '#b8322a',
};

export const ACTION_MARK_FALLBACK = '#6d7978';

/** Badge classes: tinted background, dark text in the same hue (AA contrast). */
export const ACTION_BADGE: Record<string, string> = {
  allowed: 'bg-ink-100 text-ink-700 ring-ink-200',
  masked: 'bg-warning-50 text-warning-800 ring-warning-200',
  blocked: 'bg-danger-50 text-danger-800 ring-danger-200',
  rate_limited: 'bg-notice-50 text-notice-800 ring-notice-200',
};

export function actionLabel(action: string): string {
  return ACTION_LABEL[action] ?? action;
}

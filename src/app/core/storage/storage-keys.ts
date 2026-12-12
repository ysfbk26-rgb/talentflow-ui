/**
 * Every localStorage key used by the app, in one place.
 * Note: 'tf.theme' is also read by the inline script in src/index.html (prevents a theme flash).
 */
export const STORAGE_KEYS = {
  theme: 'tf.theme',
  session: 'tf.session',
  sidebarCollapsed: 'tf.sidebar-collapsed',
  locale: 'talentflow.locale',
  timeMode: 'tf.time-mode',
  voiceConversation: 'tf.voice-conversation',
} as const;

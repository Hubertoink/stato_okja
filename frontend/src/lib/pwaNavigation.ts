// Workbox matches pathname + search, so token query strings must be included.
export const networkOnlyNavigationPatterns = [
  // Keep older clients from loading the app shell inside the retired login iframe.
  /^\/login-fluid\//,
  /^\/survey\//,
  /^\/(?:email-change|accept-invite|reset-password|reset-password-request)(?:[/?]|$)/,
];

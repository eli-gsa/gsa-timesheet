// Shown at the bottom of the side menu so a release can be identified at a glance.
// Bump APP_RELEASE with each batch of changes; the short commit id is added by
// Vercel at build time.
export const APP_RELEASE = "1.4";

export function appVersionLabel() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  return sha ? `Version ${APP_RELEASE} · ${sha}` : `Version ${APP_RELEASE}`;
}

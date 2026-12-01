# Public website / account screen split
- /website is the public information site, with synthetic illustrations, test legal notices and demo link. / remains the existing PWA demo for backwards compatibility. No fabricated APK download URL. A dedicated domain or root cutover is a later release decision.
- /account preserves the authenticated synthetic editor, now with eight allowlisted hash screens. Existing legacy hash links remain accepted. No change to finance calculations, roles, mutations or database schema. It is NOT a production read-only access role; server-side channel scopes remain future work.
- Android offline demo remains isolated, using existing shared twelve-screen navigation. Online Android authentication remains outstanding.
- Tests: route allowlist unit tests, public website browser layout/isolation/legal navigation and unauthenticated account redirect. Authenticated browser screen tests and hosted HTTPS E2E still required.
- Legal notices are provisional test notices, not approved production legal documents. No real data or payment services enabled.

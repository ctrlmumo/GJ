const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'support@gj-pi.vercel.app';
const SERVICE_URL = 'https://gj-pi.vercel.app/';

export const LEGAL_DOCS = {
  privacy: {
    title: 'Privacy Policy',
    effectiveDate: 'December 13, 2026',
    serviceUrl: SERVICE_URL,
    intro:
      'G&J ("we," "our," or "us") provides a private digital space designed for two paired individuals to coordinate across time zones and share daily updates, schedules, countdowns, and bookmarks. This Privacy Policy explains what information we collect, how we use and store it, and your choices regarding your data.',
    sections: [
      {
        heading: '1. Overview',
        body: [
          'G&J is built for private, two-person coordination. We collect only the information needed to authenticate your account, pair you with your partner, and sync your shared space.',
        ],
      },
      {
        heading: '2. Information We Collect',
        body: [
          'Account & Authentication Data: Your email address, display name or initial, authentication tokens, and basic profile identifiers provided if you sign in via Google OAuth or email magic link.',
          'Profile & Preferences: Your selected timezone, avatar style preferences, and custom status avatar images (421×421 PNG files) that you choose to upload.',
          'Shared Space Content: Invite/pairing codes used to connect two accounts, real-time status updates, availability schedules, trip itineraries, event countdowns, and saved bookmarks/folders.',
          'Technical & Storage Data: Browser local storage keys (such as session authentication tokens) and standard server request logs (IP address, browser type, timestamps, and error diagnostics) required to operate and secure the service.',
        ],
      },
      {
        heading: '3. How We Use Your Information',
        body: [
          'Core Functionality: Authenticating your account, pairing your account with your designated partner’s account, converting local times across time zones, and syncing statuses, calendars, countdowns, and bookmarks between paired members.',
          'Service Reliability & Security: Debugging technical issues, preventing unauthorized access to private spaces, and maintaining API performance.',
          'Transactional Communications: Sending one-time authentication magic links or essential account/security notices. We do not send marketing spam or sell your personal data.',
        ],
      },
      {
        heading: '4. How Information Is Shared',
        body: [
          'With Your Paired Partner: G&J is built around a two-person shared space. Once you create or join a space using an invite code, your display name, timezone, active status, custom status avatars, shared calendar availability, itineraries, countdowns, and shared bookmarks are visible to your paired partner.',
          'Infrastructure & Service Providers: We rely on third-party infrastructure providers (such as Vercel for hosting, Supabase for database/auth/storage, and Google for OAuth authentication) solely to run the application.',
          'Legal Compliance: We may disclose information if required to do so by applicable law, valid legal process, or to protect the rights and safety of users.',
        ],
      },
      {
        heading: '5. Data Retention & Deletion',
        body: [
          `We retain your account and shared space data for as long as your account remains active. You may update your profile details or remove custom avatars at any time within the app. If you wish to disconnect from a space or permanently delete your account and associated data, contact us at ${SUPPORT_EMAIL} and we will process your deletion request within a reasonable timeframe.`,
        ],
      },
      {
        heading: '6. Security',
        body: [
          'We use industry-standard transport encryption (HTTPS) and token-based session authentication to protect your data in transit and at rest. However, no online service can guarantee absolute security; please keep your email account and space invite codes confidential.',
        ],
      },
      {
        heading: "7. Children's Privacy",
        body: [
          'G&J is not intended for individuals under the age of 13 (or the applicable age of digital consent in your jurisdiction), and we do not knowingly collect personal data from children.',
        ],
      },
      {
        heading: '8. Changes to This Policy',
        body: [
          'We may update this Privacy Policy from time to time as G&J evolves. Any updates will be posted on this page with a revised effective date.',
        ],
      },
      {
        heading: '9. Contact',
        body: [`For privacy questions or data requests, contact: ${SUPPORT_EMAIL}`],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    effectiveDate: 'December 13, 2026',
    serviceUrl: SERVICE_URL,
    intro: `By accessing or using G&J (${SERVICE_URL}), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the service.`,
    sections: [
      {
        heading: '1. Acceptance of Terms',
        body: [
          `By accessing or using G&J (${SERVICE_URL}), you agree to be bound by these Terms. If you do not agree to these Terms, please do not use the service.`,
        ],
      },
      {
        heading: '2. Description of Service',
        body: [
          'G&J is a personal coordination web application designed for two paired users to share real-time statuses, timezone clocks, availability calendars, itineraries, countdowns, and bookmarks within a private space.',
        ],
      },
      {
        heading: '3. Eligibility & Account Registration',
        body: [
          'You must be at least 13 years old (or the minimum legal age in your country) to use G&J.',
          'You may register using Google OAuth or a valid email address. You are responsible for maintaining access to your email/Google account and for all activity conducted under your session.',
          'Each shared space is intended for up to two individuals. You agree to share invite codes only with the person you intend to pair with.',
        ],
      },
      {
        heading: '4. User Content & Acceptable Use',
        body: [
          'You retain ownership of the text, schedules, bookmarks, and custom avatar images you upload or create in G&J. By uploading content, you grant us a limited license to host, store, and display that content to you and your paired partner solely to operate the service.',
          'You agree not to: upload unlawful, infringing, abusive, or malicious content; attempt to bypass authentication or access another user’s private space without authorization; scrape data or disrupt the servers and APIs powering G&J; or use the service for commercial redistribution, automated spam, or any illegal purpose.',
        ],
      },
      {
        heading: '5. Third-Party Services',
        body: [
          'G&J integrates with third-party authentication and hosting services (including Google Sign-In and Vercel). Your use of Google authentication is also subject to Google’s applicable terms and privacy policies.',
        ],
      },
      {
        heading: '6. Service Availability & Modifications',
        body: [
          'G&J is provided on an ongoing basis and may be updated, modified, or temporarily unavailable for maintenance or improvements. We reserve the right to modify or discontinue features at any time without liability.',
        ],
      },
      {
        heading: '7. Termination',
        body: [
          'You may stop using G&J at any time. We reserve the right to suspend or terminate accounts that violate these Terms, abuse system resources, or compromise the security of the service.',
        ],
      },
      {
        heading: '8. Disclaimers',
        body: [
          'G&J is provided "AS IS" and "AS AVAILABLE" without warranties of any kind, express or implied, including fitness for a particular purpose, uninterrupted availability, or absolute accuracy of timezone/calendar displays. You should not rely solely on G&J for critical time-sensitive obligations (such as flight check-ins or medical schedules).',
        ],
      },
      {
        heading: '9. Limitation of Liability',
        body: [
          'To the maximum extent permitted by applicable law, G&J and its creator(s) shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of data, arising out of or related to your use of the service.',
        ],
      },
      {
        heading: '10. Governing Law',
        body: [
          'These Terms shall be governed by and construed in accordance with the laws of Kenya, without regard to conflict-of-law principles.',
        ],
      },
      {
        heading: '11. Contact',
        body: [`If you have questions about these Terms, contact: ${SUPPORT_EMAIL}`],
      },
    ],
  },
};

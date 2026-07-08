import React from 'react';

const Section = ({ title, children }) => (
  <div style={s.section}>
    <h2 style={s.h2}>{title}</h2>
    <div style={s.body}>{children}</div>
  </div>
);

export default function PrivacyPage() {
  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <a href="/dashboard" style={s.back}>← Back to App</a>
          <h1 style={s.title}>Privacy Policy</h1>
          <p style={s.meta}>Last updated: July 2, 2026</p>
        </div>

        <Section title="1. Information We Collect">
          <ul style={s.list}>
            <li style={s.li}><strong style={s.strong}>Mobile Number</strong> — Used for OTP-based authentication. We do not store your OTP after verification.</li>
            <li style={s.li}><strong style={s.strong}>Profile Information</strong> — Name, exam category, and institute association provided during setup.</li>
            <li style={s.li}><strong style={s.strong}>Usage Data</strong> — Test attempts, scores, study logs, and group activity used to power your dashboard and revision schedule.</li>
            <li style={s.li}><strong style={s.strong}>UPI ID</strong> — Collected only when you submit a withdrawal request. Used solely for payment processing.</li>
          </ul>
        </Section>

        <Section title="2. How We Use Your Information">
          <ul style={s.list}>
            <li style={s.li}>To authenticate you via OTP and maintain your session.</li>
            <li style={s.li}>To generate personalised tests that avoid questions you've already seen.</li>
            <li style={s.li}>To power spaced-repetition revision reminders.</li>
            <li style={s.li}>To calculate leaderboard rankings, XP, and badges within study groups.</li>
            <li style={s.li}>To process marketplace transactions and wallet credits/withdrawals.</li>
            <li style={s.li}>To send important platform notifications.</li>
          </ul>
        </Section>

        <Section title="3. OTP and SMS">
          <p>We use third-party SMS providers (2Factor.in / MSG91) to send OTPs. Your mobile number is shared with the SMS provider solely for delivering the OTP. In development/demo mode, OTP is always <strong style={s.strong}>123456</strong> and no SMS is sent.</p>
        </Section>

        <Section title="4. Data Sharing">
          <p>We do not sell, rent, or share your personal information with third parties for marketing purposes. We may share data with:</p>
          <ul style={s.list}>
            <li style={s.li}><strong style={s.strong}>SMS Providers</strong> — Your mobile number, to deliver OTPs.</li>
            <li style={s.li}><strong style={s.strong}>AWS (Amazon Web Services)</strong> — Our infrastructure provider. Data is stored in the ap-south-1 (Mumbai) region.</li>
            <li style={s.li}><strong style={s.strong}>Law Enforcement</strong> — If required by Indian law or a valid court order.</li>
          </ul>
        </Section>

        <Section title="5. Data Retention">
          <p>We retain your account data as long as your account is active. If you request account deletion, we will remove your personal data within 30 days, except where retention is required by law.</p>
        </Section>

        <Section title="6. Security">
          <p>We take reasonable technical measures to protect your data including JWT-based authentication, HTTPS encryption in transit, and restricted database access. No system is 100% secure — please do not share your OTP with anyone.</p>
        </Section>

        <Section title="7. Children's Privacy">
          <p>TestPrep is intended for users aged 13 and above. We do not knowingly collect personal information from children under 13. Contact us if you believe a minor has provided their information.</p>
        </Section>

        <Section title="8. Your Rights">
          <p>You have the right to access, correct, or request deletion of your personal data. Contact us at <a href="mailto:info@roadmateindia.com" style={s.link}>info@roadmateindia.com</a> to exercise these rights.</p>
        </Section>

        <Section title="9. Cookies">
          <p>The web app uses localStorage to store your JWT tokens for session management. No third-party tracking cookies are used.</p>
        </Section>

        <Section title="10. Changes to This Policy">
          <p>We may update this Privacy Policy periodically. Continued use of the App after updates means you accept the revised policy. Significant changes will be communicated in-app.</p>
        </Section>

        <Section title="11. Contact">
          <p>For privacy-related questions or data requests: <a href="mailto:info@roadmateindia.com" style={s.link}>info@roadmateindia.com</a></p>
        </Section>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)', paddingBottom: 64 },
  container: { maxWidth: 720, margin: '0 auto', padding: '40px 20px', display: 'flex', flexDirection: 'column', gap: 32 },
  header: { display: 'flex', flexDirection: 'column', gap: 8 },
  back: { color: 'var(--text-muted)', fontSize: 14, textDecoration: 'none', alignSelf: 'flex-start' },
  title: { fontFamily: 'Sora', fontSize: 34, fontWeight: 800 },
  meta: { color: 'var(--text-muted)', fontSize: 13 },
  section: { display: 'flex', flexDirection: 'column', gap: 10 },
  h2: { fontFamily: 'Sora', fontSize: 18, fontWeight: 700, color: 'var(--primary-light)' },
  body: { color: 'var(--text-muted)', fontSize: 15, lineHeight: 1.75 },
  list: { listStyleType: 'disc', paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 },
  li: { lineHeight: 1.65 },
  strong: { color: 'var(--text)', fontWeight: 600 },
  link: { color: 'var(--primary-light)', textDecoration: 'underline' },
};

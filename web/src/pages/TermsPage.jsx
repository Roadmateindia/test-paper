import React from 'react';

const Section = ({ title, children }) => (
  <div style={s.section}>
    <h2 style={s.h2}>{title}</h2>
    <div style={s.body}>{children}</div>
  </div>
);

export default function TermsPage() {
  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <a href="/dashboard" style={s.back}>← Back to App</a>
          <h1 style={s.title}>Terms &amp; Conditions</h1>
          <p style={s.meta}>Last updated: July 2, 2026</p>
        </div>

        <Section title="1. Acceptance of Terms">
          <p>By accessing or using TestPrep ("the App"), you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the App.</p>
        </Section>

        <Section title="2. Use of the App">
          <p>TestPrep is an exam preparation platform for students preparing for competitive examinations including RAS/RPSC, UPSC, SSC, NEET, and others.</p>
          <p style={s.para}>You must be at least 13 years of age to use this App. By using the App, you represent that you meet this requirement.</p>
          <p style={s.para}>You agree not to misuse the platform — including attempting to hack, scrape, reverse-engineer, or distribute content without permission.</p>
        </Section>

        <Section title="3. Account and Access">
          <p>Access requires a one-time lifetime subscription of ₹100 or a valid promo code provided by an authorised institution.</p>
          <p style={s.para}>You are responsible for maintaining the confidentiality of your account and all activity under your mobile number.</p>
          <p style={s.para}>We reserve the right to terminate accounts that violate these terms.</p>
        </Section>

        <Section title="4. User-Generated Content">
          <p>Users may create and publish question papers on the marketplace. By publishing, you confirm that:</p>
          <ul style={s.list}>
            <li style={s.li}>You own or have rights to the content.</li>
            <li style={s.li}>The content does not infringe on any third-party intellectual property rights.</li>
            <li style={s.li}>The content is accurate and appropriate for an educational context.</li>
          </ul>
          <p style={s.para}>TestPrep reserves the right to remove content that violates these guidelines without prior notice.</p>
        </Section>

        <Section title="5. Marketplace and Payments">
          <p>Users may sell question papers through the TestPrep Marketplace. Paper creators receive 70% of each sale as commission, credited to their in-app wallet.</p>
          <p style={s.para}>Wallet withdrawals are subject to a minimum of ₹10 and are processed within 2–3 business days via UPI.</p>
          <p style={s.para}>TestPrep retains 30% of each marketplace transaction as a platform fee.</p>
          <p style={s.para}>All prices are in Indian Rupees (INR). TestPrep is not responsible for banking delays or UPI failures outside our control.</p>
        </Section>

        <Section title="6. Intellectual Property">
          <p>All platform content, design, and code created by TestPrep is protected by intellectual property laws. Question content created by users remains the property of the creator. By publishing on the marketplace, creators grant TestPrep a non-exclusive licence to display the content on the platform.</p>
        </Section>

        <Section title="7. Disclaimer of Warranties">
          <p>The App is provided "as is" without warranties of any kind. We do not guarantee that the App will be error-free or that content will be 100% accurate. TestPrep does not guarantee exam success.</p>
        </Section>

        <Section title="8. Limitation of Liability">
          <p>To the maximum extent permitted by law, TestPrep shall not be liable for any indirect, incidental, or consequential damages. Our total liability shall not exceed the amount you paid for your subscription (₹100).</p>
        </Section>

        <Section title="9. Governing Law">
          <p>These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Rajasthan, India.</p>
        </Section>

        <Section title="10. Changes to Terms">
          <p>We may update these Terms from time to time. Continued use of the App after changes constitutes acceptance. Significant changes will be communicated via in-app notification.</p>
        </Section>

        <Section title="11. Contact">
          <p>For questions about these Terms, contact: <a href="mailto:info@roadmateindia.com" style={s.link}>info@roadmateindia.com</a></p>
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
  para: { marginTop: 10 },
  list: { listStyleType: 'disc', paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 },
  li: { lineHeight: 1.6 },
  link: { color: 'var(--primary-light)', textDecoration: 'underline' },
};

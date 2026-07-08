import React from 'react';

const Section = ({ title, children }) => (
  <div style={s.section}>
    <h2 style={s.h2}>{title}</h2>
    <div style={s.body}>{children}</div>
  </div>
);

export default function RefundPage() {
  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <a href="/dashboard" style={s.back}>← Back to App</a>
          <h1 style={s.title}>Refund Policy</h1>
          <p style={s.meta}>Last updated: July 2, 2026</p>
        </div>

        <Section title="1. Subscription Refunds">
          <p>The TestPrep lifetime subscription is priced at ₹100 (one-time payment).</p>
          <p style={s.para}>You may request a full refund within <strong style={s.strong}>7 days</strong> of purchase, provided you have not:</p>
          <ul style={s.list}>
            <li style={s.li}>Attempted more than 3 practice tests.</li>
            <li style={s.li}>Created or published any question papers on the marketplace.</li>
            <li style={s.li}>Downloaded or copied any content from the platform.</li>
          </ul>
          <p style={s.para}>Approved refunds will be credited to the original payment method within 5–7 business days.</p>
        </Section>

        <Section title="2. Marketplace Paper Purchases">
          <p>Purchases of user-created papers on the TestPrep Marketplace are <strong style={s.strong}>non-refundable</strong> once you have accessed the questions (i.e., started solving).</p>
          <p style={s.para}>If you purchased a paper but have not yet opened it, you may contact us within 48 hours for a refund consideration.</p>
          <p style={s.para}>If a paper is found to contain materially incorrect or plagiarised content, a full refund will be issued after review.</p>
        </Section>

        <Section title="3. Promo Code Activations">
          <p>Subscriptions activated using a promo code are provided at no charge and are therefore not eligible for any monetary refund.</p>
        </Section>

        <Section title="4. How to Request a Refund">
          <p>To request a refund, email <a href="mailto:info@roadmateindia.com" style={s.link}>info@roadmateindia.com</a> with:</p>
          <ul style={s.list}>
            <li style={s.li}>Your registered mobile number.</li>
            <li style={s.li}>The reason for the refund request.</li>
            <li style={s.li}>Your payment transaction ID or screenshot.</li>
          </ul>
          <p style={s.para}>We will respond within 2 business days.</p>
        </Section>

        <Section title="5. Wallet Withdrawals">
          <p>Wallet balance earned from marketplace commissions is not a payment to TestPrep and is not subject to this refund policy. See the Terms &amp; Conditions for withdrawal rules.</p>
        </Section>

        <Section title="6. Contact">
          <p>For refund queries: <a href="mailto:info@roadmateindia.com" style={s.link}>info@roadmateindia.com</a></p>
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
  strong: { color: 'var(--text)', fontWeight: 600 },
  link: { color: 'var(--primary-light)', textDecoration: 'underline' },
};

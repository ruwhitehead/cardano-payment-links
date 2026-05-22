import { useSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";
import type { CSSProperties } from "react";

// ─── Sub-components ───────────────────────────────────────────────────────────

function Step({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <div style={stepStyle}>
      <div style={stepNumberStyle}>{number}</div>
      <div>
        <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600, color: "#1a1a2e" }}>{title}</h3>
        <p style={{ margin: 0, color: "#555", lineHeight: 1.6, fontSize: 14 }}>{children}</p>
      </div>
    </div>
  );
}

function Fact({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div style={factStyle}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <span style={{ color: "#444", fontSize: 14, lineHeight: 1.5 }}>{children}</span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <main id="main-content" style={mainStyle}>
        <p style={{ color: "#595959", textAlign: "center", marginTop: 80 }}>Loading…</p>
      </main>
    );
  }

  return (
    <main id="main-content" style={mainStyle}>

      {/* ── Hero ─────────────────────────────────────────── */}
      <div style={heroStyle}>
        <div style={logoMarkStyle}>₳</div>
        <h1 style={titleStyle}>Cardano Payment Links</h1>
        <p style={taglineStyle}>
          Create a shareable link — anyone with a Cardano wallet can pay you directly on-chain.
          No checkout integrations. No middlemen. Funds go straight to your address.
        </p>
      </div>

      {/* ── How it works ─────────────────────────────────── */}
      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>How it works</h2>
        <div style={stepsContainerStyle}>
          <Step number="1" title="Create a payment link">
            Enter a Cardano wallet address, an amount in ADA, and an optional note.
            We generate a unique URL you can share anywhere.
          </Step>
          <Step number="2" title="Share it">
            Send the link by email, chat, invoice, or QR code.
            The payer doesn't need an account — just a Cardano wallet.
          </Step>
          <Step number="3" title="Get paid on-chain">
            The payer connects their wallet (Nami, Eternl, Lace…) and signs the transaction.
            ADA lands in your address; we track the confirmation automatically.
          </Step>
        </div>
      </section>

      {/* ── Key facts ────────────────────────────────────── */}
      <section style={{ ...sectionStyle, background: "#f8f9ff", borderRadius: 12, padding: "24px 28px" }}>
        <div style={factsGridStyle}>
          <Fact icon="🔒">Non-custodial — your private keys never leave your wallet</Fact>
          <Fact icon="⛓️">Every payment is a real, verifiable Cardano transaction</Fact>
          <Fact icon="⚡">Status updates automatically as the transaction confirms</Fact>
          <Fact icon="⏱️">Optional expiry dates prevent stale payment requests</Fact>
        </div>
      </section>

      {/* ── Auth panel ───────────────────────────────────── */}
      {session ? (
        <div style={authPanelStyle}>
          <p style={{ margin: "0 0 20px", color: "#555" }}>
            Signed in as <strong>{session.user?.email}</strong>
          </p>
          <nav style={navStyle}>
            <Link href="/create" style={primaryButtonStyle}>
              + Create Payment Link
            </Link>
            <Link href="/history" style={secondaryButtonStyle}>
              Payment History
            </Link>
            <button onClick={() => signOut()} style={ghostButtonStyle}>
              Sign out
            </button>
          </nav>
        </div>
      ) : (
        <div style={authPanelStyle}>
          <p style={{ margin: "0 0 20px", color: "#555" }}>
            Sign in to start creating payment links.
          </p>
          <button onClick={() => signIn()} style={primaryButtonStyle}>
            Sign in
          </button>
        </div>
      )}

    </main>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const mainStyle: CSSProperties = {
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  maxWidth: 680,
  margin: "0 auto",
  padding: "40px 24px 80px",
};

const heroStyle: CSSProperties = {
  textAlign: "center",
  padding: "40px 0 32px",
};

const logoMarkStyle: CSSProperties = {
  fontSize: 48,
  color: "#0033ad",
  lineHeight: 1,
  marginBottom: 16,
};

const titleStyle: CSSProperties = {
  fontSize: 32,
  fontWeight: 700,
  color: "#1a1a2e",
  margin: "0 0 16px",
  letterSpacing: "-0.5px",
};

const taglineStyle: CSSProperties = {
  fontSize: 17,
  color: "#555",
  lineHeight: 1.7,
  maxWidth: 520,
  margin: "0 auto",
};

const sectionStyle: CSSProperties = {
  marginTop: 40,
};

const sectionTitleStyle: CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: "#1a1a2e",
  marginBottom: 20,
};

const stepsContainerStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 16,
};

const stepStyle: CSSProperties = {
  display: "flex",
  gap: 16,
  alignItems: "flex-start",
};

const stepNumberStyle: CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: "50%",
  background: "#0033ad",
  color: "#fff",
  fontSize: 14,
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const factsGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "14px 24px",
};

const factStyle: CSSProperties = {
  display: "flex",
  gap: 10,
  alignItems: "flex-start",
};

const authPanelStyle: CSSProperties = {
  marginTop: 40,
  padding: "28px 32px",
  background: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: 12,
  textAlign: "center",
};

const navStyle: CSSProperties = {
  display: "flex",
  gap: 12,
  justifyContent: "center",
  flexWrap: "wrap",
};

const primaryButtonStyle: CSSProperties = {
  padding: "10px 20px",
  background: "#0033ad",
  color: "#fff",
  borderRadius: 8,
  textDecoration: "none",
  fontWeight: 600,
  fontSize: 14,
};

const secondaryButtonStyle: CSSProperties = {
  padding: "10px 20px",
  background: "#f1f3ff",
  color: "#0033ad",
  borderRadius: 8,
  textDecoration: "none",
  fontWeight: 600,
  fontSize: 14,
};

const ghostButtonStyle: CSSProperties = {
  padding: "10px 20px",
  background: "transparent",
  color: "#595959", // #595959 on white = 7:1 contrast — passes WCAG AA
  border: "1px solid #d1d5db",
  borderRadius: 8,
  cursor: "pointer",
  fontSize: 14,
};

const googleButtonStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  padding: "12px 24px",
  background: "#fff",
  color: "#333",
  border: "1px solid #dadce0",
  borderRadius: 8,
  cursor: "pointer",
  fontSize: 15,
  fontWeight: 500,
  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
};

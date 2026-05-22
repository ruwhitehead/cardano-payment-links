import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en">
      <Head />
      <body>
        {/* Skip navigation — allows keyboard users to bypass repeated nav */}
        <a
          href="#main-content"
          style={{
            position: "absolute",
            left: "-9999px",
            top: "auto",
            width: "1px",
            height: "1px",
            overflow: "hidden",
          }}
          onFocus={(e) => {
            const el = e.currentTarget;
            el.style.left = "16px";
            el.style.top = "16px";
            el.style.width = "auto";
            el.style.height = "auto";
            el.style.zIndex = "9999";
            el.style.padding = "8px 16px";
            el.style.background = "#0033ad";
            el.style.color = "#fff";
            el.style.borderRadius = "4px";
          }}
          onBlur={(e) => {
            const el = e.currentTarget;
            el.style.left = "-9999px";
            el.style.width = "1px";
            el.style.height = "1px";
          }}
        >
          Skip to main content
        </a>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

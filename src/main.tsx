import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

const root = document.getElementById("root");

if (!root) {
  throw new Error('Root element "#root" was not found');
}

// SEO landing pages are already fully rendered into static HTML at build time.
// Their links work without React, and skipping hydration avoids markup mismatches.
const isStaticLandingPage = root.firstElementChild?.classList.contains("landing-page");

if (!isStaticLandingPage) {
  hydrateRoot(
    root,
    <StrictMode>
      <App pathname={window.location.pathname} />
    </StrictMode>
  );
}

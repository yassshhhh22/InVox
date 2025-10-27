import { useState, useEffect } from "react";
import InvoiceGenerator from "./InvoiceGenerator";
import "./App.css";
import { FileText } from "lucide-react";

export default function App() {
  useEffect(() => {
    // Create SVG favicon
    const svgString = `
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="12" fill="#007bff"/>
        <path d="M16 12H48C50.2091 12 52 13.7909 52 16V48C52 50.2091 50.2091 52 48 52H16C13.7909 52 12 50.2091 12 48V16C12 13.7909 13.7909 12 16 12Z" fill="white" fill-opacity="0.15"/>
        <line x1="18" y1="20" x2="46" y2="20" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="18" y1="30" x2="46" y2="30" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="18" y1="40" x2="32" y2="40" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="48" cy="16" r="9" fill="#28a745" stroke="white" stroke-width="2"/>
        <path d="M46 16L47 17L50 14" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>
    `;

    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);

    let favicon = document.querySelector('link[rel="icon"]');
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }
    favicon.href = url;
    favicon.type = "image/svg+xml";

    // Update document title
    document.title = "InVox - Professional Invoice Generator";

    // Handle tab visibility
    const handleVisibilityChange = () => {
      if (document.hidden) {
        document.title = "📋 InVox";
      } else {
        document.title = "InVox - Professional Invoice Generator";
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      URL.revokeObjectURL(url);
    };
  }, []);

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="navbar-brand">
            <div className="navbar-icon-wrapper">
              <FileText size={28} className="navbar-icon" />
            </div>
            <div className="brand-text">
              <h1 className="navbar-title">InVox</h1>
              <p className="brand-subtitle">Invoice Generator</p>
            </div>
          </div>
          <div className="navbar-spacer"></div>
        </div>
      </nav>

      <main className="main-content">
        <InvoiceGenerator />
      </main>
    </div>
  );
}

"use client";

export function PrintButton() {
  return (
    <button type="button" className="button button--primary needs-js" onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}

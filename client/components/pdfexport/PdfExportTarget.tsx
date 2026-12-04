"use client";

import { forwardRef, type ReactNode } from "react";

export type PdfExportTargetProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Wrap content that should be captured for PDF export.
 * Pass the ref to PdfExportButton or usePdfExport.exportRef.
 */
export const PdfExportTarget = forwardRef<HTMLDivElement, PdfExportTargetProps>(
  function PdfExportTarget({ children, className }, ref) {
    return (
      <div ref={ref} className={className} data-testid="pdf-export-target">
        {children}
      </div>
    );
  },
);

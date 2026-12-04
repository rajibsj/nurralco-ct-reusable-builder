"use client";

import React, { useRef, type ReactNode, type RefObject } from "react";
import { usePdfExport } from "@/hooks/usePdfExport";
import type { PdfExportOptions } from "@/lib/pdfexport/types";

export type PdfExportButtonProps = {
  children?: ReactNode;
  contentRef?: RefObject<HTMLElement>;
  getElement?: () => HTMLElement | null;
  title?: string;
  filename?: string;
  sourceId?: string;
  sourceType?: string;
  options?: PdfExportOptions;
  className?: string;
  disabled?: boolean;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
};

export function PdfExportButton({
  children = "Download PDF",
  contentRef,
  getElement,
  title,
  filename,
  sourceId,
  sourceType,
  options,
  className,
  disabled,
  onSuccess,
  onError,
}: PdfExportButtonProps) {
  const fallbackRef = useRef<HTMLDivElement>(null);
  const { exporting, exportElement } = usePdfExport({
    defaultTitle: title,
    defaultFilename: filename,
    onSuccess: onSuccess ? () => onSuccess() : undefined,
    onError,
  });

  const handleClick = async () => {
    const target =
      getElement?.() ?? contentRef?.current ?? fallbackRef.current?.parentElement;

    if (!target) {
      onError?.(new Error("No export target element found"));
      return;
    }

    await exportElement(target, {
      title,
      filename,
      sourceId,
      sourceType,
      ...options,
    });
  };

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      disabled={disabled || exporting}
      data-testid="pdf-export-button"
    >
      {exporting ? "Generating PDF…" : children}
    </button>
  );
}

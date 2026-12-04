"use client";

import { useCallback, useState, type RefObject } from "react";
import { supabase } from "@/lib/supabaseClient";
import { exportElementToPdf } from "@/lib/pdfexport/pdfExport";
import type { PdfExportOptions, PdfExportResult, UsePdfExportOptions } from "@/lib/pdfexport/types";

export function usePdfExport({
  defaultTitle,
  defaultFilename,
  onSuccess,
  onError,
}: UsePdfExportOptions = {}) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logExport = useCallback(
    async (result: PdfExportResult, sourceId?: string, sourceType?: string) => {
      const { data: authData } = await supabase.auth.getUser();
      await supabase.from("pdf_export_logs").insert({
        source_id: sourceId ?? null,
        source_type: sourceType ?? null,
        filename: result.filename,
        page_count: result.pageCount,
        user_id: authData.user?.id ?? null,
      });
    },
    [],
  );

  const exportElement = useCallback(
    async (
      element: HTMLElement,
      options: PdfExportOptions & { sourceId?: string; sourceType?: string } = {},
    ) => {
      const { sourceId, sourceType, ...exportOptions } = options;

      setExporting(true);
      setError(null);

      try {
        const result = await exportElementToPdf(element, {
          title: defaultTitle,
          filename: defaultFilename,
          ...exportOptions,
        });

        await logExport(result, sourceId, sourceType).catch(() => {});
        onSuccess?.(result);
        return result;
      } catch (err) {
        const exportError = err instanceof Error ? err : new Error("PDF export failed");
        setError(exportError.message);
        onError?.(exportError);
        throw exportError;
      } finally {
        setExporting(false);
      }
    },
    [defaultFilename, defaultTitle, logExport, onError, onSuccess],
  );

  const exportRef = useCallback(
    async (
      ref: RefObject<HTMLElement>,
      options: PdfExportOptions & { sourceId?: string; sourceType?: string } = {},
    ) => {
      if (!ref.current) {
        throw new Error("Export target element is not available");
      }
      return exportElement(ref.current, options);
    },
    [exportElement],
  );

  return {
    exporting,
    error,
    exportElement,
    exportRef,
  };
}

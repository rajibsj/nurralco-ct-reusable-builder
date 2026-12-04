import type { RefObject } from "react";

export type PdfOrientation = "portrait" | "landscape";
export type PdfFormat = "a4" | "letter";

export interface PdfExportOptions {
  filename?: string;
  title?: string;
  scale?: number;
  orientation?: PdfOrientation;
  format?: PdfFormat;
  marginMm?: number;
  titleFontSize?: number;
  backgroundColor?: string;
  /** Avoid splitting <img> elements across pages */
  respectImageBoundaries?: boolean;
  /** html2canvas options override */
  canvasOptions?: Partial<Html2CanvasOptions>;
}

export interface Html2CanvasOptions {
  scale: number;
  useCORS: boolean;
  logging: boolean;
  backgroundColor: string;
}

export interface PdfExportResult {
  filename: string;
  pageCount: number;
  blob?: Blob;
}

export interface PdfExportPreset {
  id: string;
  name: string;
  orientation: PdfOrientation;
  format: PdfFormat;
  margin_mm: number;
  scale: number;
  respect_image_boundaries: boolean;
  created_at: string;
}

export interface PdfExportLogRow {
  id: string;
  source_id: string | null;
  source_type: string | null;
  filename: string;
  page_count: number;
  user_id: string | null;
  created_at: string;
}

export interface UsePdfExportOptions {
  defaultTitle?: string;
  defaultFilename?: string;
  onSuccess?: (result: PdfExportResult) => void;
  onError?: (error: Error) => void;
}

export interface UsePdfExportResult {
  exporting: boolean;
  error: string | null;
  exportElement: (element: HTMLElement, options?: PdfExportOptions) => Promise<PdfExportResult>;
  exportRef: (ref: RefObject<HTMLElement>, options?: PdfExportOptions) => Promise<PdfExportResult>;
}

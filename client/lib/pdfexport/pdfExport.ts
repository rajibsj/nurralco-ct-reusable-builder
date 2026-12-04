import type { PdfExportOptions, PdfExportResult, PdfFormat, PdfOrientation } from "./types";

const PX_TO_MM = 0.264583;

const orientationMap: Record<PdfOrientation, "p" | "l"> = {
  portrait: "p",
  landscape: "l",
};

export const buildFilename = (title: string | undefined, fallback: string): string => {
  const base = (title || fallback).replace(/\s+/g, "_").replace(/[^\w.-]/g, "");
  const date = new Date().toISOString().split("T")[0];
  return `${base}_${date}.pdf`;
};

type ImagePosition = { top: number; bottom: number };

const collectImagePositions = (element: HTMLElement, scale: number): ImagePosition[] => {
  const containerRect = element.getBoundingClientRect();
  const positions: ImagePosition[] = [];

  element.querySelectorAll("img").forEach((img) => {
    const rect = img.getBoundingClientRect();
    const relativeTop = rect.top - containerRect.top;
    positions.push({
      top: relativeTop * scale,
      bottom: (relativeTop + rect.height) * scale,
    });
  });

  return positions;
};

const cropPageSection = (
  sourceCanvas: HTMLCanvasElement,
  sourceY: number,
  sourceHeight: number,
): string => {
  const pageCanvas = document.createElement("canvas");
  pageCanvas.width = sourceCanvas.width;
  pageCanvas.height = Math.ceil(sourceHeight);

  const ctx = pageCanvas.getContext("2d");
  if (!ctx) throw new Error("Failed to create canvas context");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
  ctx.drawImage(
    sourceCanvas,
    0,
    sourceY,
    sourceCanvas.width,
    sourceHeight,
    0,
    0,
    sourceCanvas.width,
    sourceHeight,
  );

  return pageCanvas.toDataURL("image/png");
};

const adjustPageBreakForImages = (
  imagePositions: ImagePosition[],
  currentCanvasY: number,
  nextPageCanvasY: number,
): number => {
  let adjusted = nextPageCanvasY;

  for (const imgPos of imagePositions) {
    if (imgPos.top < nextPageCanvasY && imgPos.bottom > currentCanvasY) {
      if (imgPos.top < nextPageCanvasY && nextPageCanvasY < imgPos.bottom) {
        adjusted = Math.min(adjusted, imgPos.top);
      }
    }
  }

  return adjusted;
};

type RenderedPdf = {
  pdf: import("jspdf").jsPDF;
  pageCount: number;
  filename: string;
};

async function renderPdf(
  element: HTMLElement,
  options: PdfExportOptions = {},
): Promise<RenderedPdf> {
  const {
    filename,
    title,
    scale = 2,
    orientation = "portrait",
    format = "a4",
    marginMm = 20,
    titleFontSize = 18,
    backgroundColor = "#ffffff",
    respectImageBoundaries = true,
    canvasOptions = {},
  } = options;

  const [jspdfModule, html2canvasModule] = await Promise.all([
    import("jspdf"),
    import("html2canvas"),
  ]);

  const canvas = await html2canvasModule.default(element, {
    scale,
    useCORS: true,
    logging: false,
    backgroundColor,
    ...canvasOptions,
  });

  const { jsPDF } = jspdfModule;
  const pdf = new jsPDF(orientationMap[orientation], "mm", format as PdfFormat);
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const maxWidth = pdfWidth - marginMm * 2;

  const actualWidthPx = canvas.width / scale;
  const actualHeightPx = canvas.height / scale;
  const imgWidthMm = actualWidthPx * PX_TO_MM;
  const imgHeightMm = actualHeightPx * PX_TO_MM;

  const widthRatio = maxWidth / imgWidthMm;
  const scaledWidthMm = maxWidth;
  const scaledHeightMm = imgHeightMm * widthRatio;

  let yStart = marginMm;
  if (title) {
    pdf.setFontSize(titleFontSize);
    pdf.text(title, marginMm, marginMm);
    yStart = marginMm + 10;
  }

  const availableHeight = pdfHeight - yStart - marginMm;
  const imagePositions = respectImageBoundaries
    ? collectImagePositions(element, scale)
    : [];

  let yPositionMm = 0;
  let pageCount = 1;

  while (yPositionMm < scaledHeightMm) {
    if (yPositionMm > 0) {
      pdf.addPage();
      pageCount += 1;
    }

    const currentCanvasY = (yPositionMm / widthRatio / PX_TO_MM) * scale;
    let nextPageCanvasY = ((yPositionMm + availableHeight) / widthRatio / PX_TO_MM) * scale;

    if (respectImageBoundaries && imagePositions.length > 0) {
      nextPageCanvasY = adjustPageBreakForImages(
        imagePositions,
        currentCanvasY,
        nextPageCanvasY,
      );
    }

    const adjustedHeightPx = nextPageCanvasY - currentCanvasY;
    const remainingHeight = scaledHeightMm - yPositionMm;
    const heightToAdd = Math.min(
      (adjustedHeightPx / scale) * PX_TO_MM * widthRatio,
      remainingHeight,
    );

    const sourceHeight = (heightToAdd / widthRatio / PX_TO_MM) * scale;
    const pageImgData = cropPageSection(canvas, currentCanvasY, sourceHeight);

    pdf.addImage(
      pageImgData,
      "PNG",
      marginMm,
      yPositionMm === 0 ? yStart : marginMm,
      scaledWidthMm,
      heightToAdd,
    );

    yPositionMm += heightToAdd;
  }

  return {
    pdf,
    pageCount,
    filename: filename ?? buildFilename(title, "document"),
  };
}

/**
 * Export an HTML element to a downloadable PDF using html2canvas + jsPDF.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  options: PdfExportOptions = {},
): Promise<PdfExportResult> {
  const { pdf, pageCount, filename } = await renderPdf(element, options);
  pdf.save(filename);
  return { filename, pageCount };
}

/**
 * Render PDF as Blob without triggering download.
 */
export async function exportElementToPdfBlob(
  element: HTMLElement,
  options: PdfExportOptions = {},
): Promise<{ blob: Blob; pageCount: number; filename: string }> {
  const { pdf, pageCount, filename } = await renderPdf(element, options);
  return { blob: pdf.output("blob"), pageCount, filename };
}

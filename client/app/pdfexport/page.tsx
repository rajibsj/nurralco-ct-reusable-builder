"use client";

import React, { useRef } from "react";
import { PdfExportTarget } from "@/components/pdfexport/PdfExportTarget";
import { PdfExportButton } from "@/components/pdfexport/PdfExportButton";

export default function PdfExportDemoPage() {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div style={{ padding: 24 }}>
      <h1>PDF Export Demo</h1>

      <PdfExportTarget ref={ref}>
        <div style={{ background: "#fff", padding: 20 }}>
          <h2>Report Title</h2>
          <p>This is an example report area. Images and long content will be paginated.</p>
          <img src="https://via.placeholder.com/600x200" alt="example" style={{ maxWidth: "100%" }} />
          <p style={{ marginTop: 16 }}>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero.
            Sed cursus ante dapibus diam. Sed nisi. Nulla quis sem at nibh elementum imperdiet.
          </p>
        </div>
      </PdfExportTarget>

      <div style={{ marginTop: 16 }}>
        <PdfExportButton contentRef={ref} title="Demo Report" filename="demo_report.pdf">
          Download PDF
        </PdfExportButton>
      </div>
    </div>
  );
}

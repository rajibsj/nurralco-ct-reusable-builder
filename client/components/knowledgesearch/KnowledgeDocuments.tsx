import React, { useRef, useState } from "react";
import { useKnowledge } from "@/hooks/useKnowledge";

export type KnowledgeDocumentsProps = {
  token?: string;
  category?: string;
};

export function KnowledgeDocuments({ token, category = "global" }: KnowledgeDocumentsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    documents,
    loading,
    error,
    uploadProgress,
    webResults,
    searching,
    uploadFile,
    uploadFromUrl,
    removeDocument,
    searchWeb,
    importWebResult,
  } = useKnowledge({
    token,
    filters: category ? { category } : undefined,
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !token) return;
    await uploadFile(file, { category });
    event.target.value = "";
  };

  const handleUrlUpload = async () => {
    if (!urlInput.trim() || !token) return;
    await uploadFromUrl(urlInput.trim(), { category });
    setUrlInput("");
  };

  const handleWebSearch = async () => {
    if (!searchQuery.trim()) return;
    await searchWeb(searchQuery.trim());
  };

  if (!token) {
    return <p>Sign in to manage knowledge documents.</p>;
  }

  if (loading) {
    return <p>Loading documents…</p>;
  }

  if (error) {
    return <p role="alert">Error: {error}</p>;
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Upload</h2>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
            data-testid="file-input"
          />
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            Upload file
          </button>
          <input
            type="url"
            placeholder="https://example.com/document.pdf"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            aria-label="Document URL"
          />
          <button type="button" onClick={handleUrlUpload}>
            Ingest URL
          </button>
        </div>
        {uploadProgress && (
          <p data-testid="upload-progress">
            Upload {uploadProgress.status}
            {uploadProgress.progress != null ? ` — ${uploadProgress.progress}%` : ""}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Web search</h2>
        <div className="flex gap-2">
          <input
            type="search"
            placeholder="Search the web for documents"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Web search query"
          />
          <button type="button" onClick={handleWebSearch} disabled={searching}>
            {searching ? "Searching…" : "Search"}
          </button>
        </div>
        {webResults.length > 0 && (
          <ul>
            {webResults.map((result) => (
              <li key={result.url} className="flex items-center justify-between gap-2">
                <span>{result.title}</span>
                <button
                  type="button"
                  onClick={() =>
                    importWebResult({
                      url: result.url,
                      title: result.title,
                      excerpt: result.excerpt,
                      source: result.source,
                      category: category as "global" | "national" | "project",
                    })
                  }
                >
                  Import
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Documents ({documents.length})</h2>
        {documents.length === 0 ? (
          <p>No documents found.</p>
        ) : (
          <ul>
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-2">
                <span>{doc.title}</span>
                <button type="button" onClick={() => removeDocument(doc.id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

"use client";
import React from "react";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { KnowledgeDocuments } from "@/components/knowledgesearch/KnowledgeDocuments";

function Inner() {
  const { token } = useAuth();
  return <KnowledgeDocuments token={token ?? undefined} category="global" />;
}

export default function Page() {
  return (
    <AuthProvider>
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">Knowledge Documents</h1>
        <Inner />
      </div>
    </AuthProvider>
  );
}

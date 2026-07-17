import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { documentApi, DocumentStatus, SearchResult } from "../../services/document.service";

const STATUS_STYLES: Record<DocumentStatus, string> = {
  PROCESSING: "bg-base-600 text-base-100",
  READY: "bg-emerald-900 text-emerald-200",
  FAILED: "bg-red-900 text-red-200",
};

export function DocumentsPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const { data: documents, isLoading } = useQuery({
    queryKey: ["documents", businessId],
    queryFn: () => documentApi.list(businessId!),
    enabled: !!businessId,
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === "PROCESSING") ? 3000 : false),
  });

  async function handleUpload(file: File) {
    setUploadError(null);
    setUploading(true);
    try {
      await documentApi.upload(businessId!, file);
      queryClient.invalidateQueries({ queryKey: ["documents", businessId] });
    } catch (err: any) {
      setUploadError(err?.response?.data?.error?.message ?? "Couldn't upload the document.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSearch() {
    if (!query.trim()) return;
    setSearchError(null);
    setSearching(true);
    try {
      const res = await documentApi.search(businessId!, query);
      setResults(res);
    } catch (err: any) {
      setSearchError(
        err?.response?.status === 500
          ? "Search isn't available yet — this requires an OpenAI API key configured on the server."
          : "Couldn't search right now."
      );
    } finally {
      setSearching(false);
    }
  }

  async function handleDelete(documentId: string) {
    await documentApi.remove(businessId!, documentId);
    queryClient.invalidateQueries({ queryKey: ["documents", businessId] });
  }

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-4">
        ← Workspace
      </button>
      <h1 className="text-xl font-semibold mb-2">Knowledge base</h1>
      <p className="text-sm text-base-400 mb-6">
        Upload policies, manuals, and other PDFs. Once processed, they become searchable and will ground
        the AI agent's answers (Phase 7).
      </p>

      <div className="mb-8">
        <label className="inline-block cursor-pointer rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors">
          {uploading ? "Uploading..." : "Upload PDF"}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            disabled={uploading}
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
          />
        </label>
        {uploadError && <p className="text-red-400 text-sm mt-2">{uploadError}</p>}
      </div>

      <div className="mb-8">
        <h2 className="text-sm font-medium text-base-200 mb-2">Uploaded documents</h2>
        {isLoading ? (
          <p className="text-base-400 text-sm">Loading...</p>
        ) : !documents || documents.length === 0 ? (
          <p className="text-base-400 text-sm">No documents uploaded yet.</p>
        ) : (
          <div className="rounded-xl border border-base-700 divide-y divide-base-700">
            {documents.map((doc) => (
              <div key={doc.id} className="flex justify-between items-center px-4 py-3 text-sm">
                <div>
                  <div>{doc.title}</div>
                  {doc.status === "FAILED" && doc.errorMessage && (
                    <div className="text-xs text-red-400 mt-0.5">{doc.errorMessage}</div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[doc.status]}`}>{doc.status}</span>
                  <button onClick={() => handleDelete(doc.id)} className="text-red-400 hover:text-red-300 text-xs">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-sm font-medium text-base-200 mb-2">Search your knowledge base</h2>
        <div className="flex gap-2 max-w-xl">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="e.g. What's our return policy?"
            className="flex-1 rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
          />
          <button
            onClick={handleSearch}
            disabled={searching}
            className="rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </div>
        {searchError && <p className="text-red-400 text-sm mt-2">{searchError}</p>}
        {results && (
          <div className="mt-4 space-y-2 max-w-xl">
            {results.length === 0 ? (
              <p className="text-base-400 text-sm">No relevant passages found.</p>
            ) : (
              results.map((r, i) => (
                <div key={i} className="rounded-lg border border-base-700 bg-base-800 p-3 text-sm">
                  <p className="text-base-200">{r.content}</p>
                  <p className="text-xs text-base-500 mt-1">Relevance: {(r.relevance * 100).toFixed(0)}%</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

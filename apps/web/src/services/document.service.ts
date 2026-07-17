import { api } from "./api";

export type DocumentStatus = "PROCESSING" | "READY" | "FAILED";

export interface DocumentItem {
  id: string;
  title: string;
  fileUrl: string;
  status: DocumentStatus;
  errorMessage?: string | null;
  createdAt: string;
}

export interface SearchResult {
  documentId: string;
  content: string;
  relevance: number;
}

export const documentApi = {
  list: (businessId: string) =>
    api.get(`/businesses/${businessId}/documents`).then((res) => res.data.documents as DocumentItem[]),

  upload: (businessId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/businesses/${businessId}/documents`, form, { headers: { "Content-Type": "multipart/form-data" } })
      .then((res) => res.data.document as DocumentItem);
  },

  remove: (businessId: string, documentId: string) => api.delete(`/businesses/${businessId}/documents/${documentId}`),

  search: (businessId: string, query: string) =>
    api
      .get(`/businesses/${businessId}/documents/search`, { params: { q: query } })
      .then((res) => res.data.results as SearchResult[]),
};

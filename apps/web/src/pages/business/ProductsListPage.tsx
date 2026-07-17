import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { useBusiness } from "../../context/BusinessContext";
import { productApi, categoryApi } from "../../services/product.service";
import { ProductCard } from "../../components/products/ProductCard";
import { ProductFilters } from "../../components/products/ProductFilters";

export function ProductsListPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ created: number; skipped: { row: number; reason: string }[] } | null>(
    null
  );

  async function handleImport(file: File) {
    setImporting(true);
    setImportResult(null);
    try {
      const result = await productApi.importCsv(businessId!, file);
      setImportResult(result);
      queryClient.invalidateQueries({ queryKey: ["products", businessId] });
      queryClient.invalidateQueries({ queryKey: ["categories", businessId] });
    } catch (err: any) {
      setImportResult({ created: 0, skipped: [{ row: 0, reason: err?.response?.data?.error?.message ?? "Import failed" }] });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const { data: categories } = useQuery({
    queryKey: ["categories", businessId],
    queryFn: () => categoryApi.list(businessId!),
    enabled: !!businessId,
  });

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ["products", businessId, search, categoryId, inStockOnly],
    queryFn: ({ pageParam }) =>
      productApi.list(businessId!, {
        search: search || undefined,
        categoryId: categoryId || undefined,
        inStock: inStockOnly || undefined,
        cursor: pageParam,
        limit: 24,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !!businessId,
  });

  const products = data?.pages.flatMap((p) => p.items) ?? [];

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={() => navigate(`/b/${businessSlug}`)}
            className="text-xs text-base-400 hover:text-base-200 mb-1"
          >
            ← Workspace
          </button>
          <h1 className="text-xl font-semibold">Products</h1>
        </div>
        <div className="flex gap-2">
          <label className="cursor-pointer flex items-center gap-1.5 rounded-lg border border-base-700 hover:bg-base-700 px-4 py-2 text-sm transition-colors">
            <Upload size={15} />
            {importing ? "Importing..." : "Import CSV"}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleImport(e.target.files[0])}
            />
          </label>
          <button
            onClick={() => navigate(`/b/${businessSlug}/products/new`)}
            className="rounded-lg bg-gold-600 hover:bg-gold px-4 py-2 text-sm font-medium transition-colors"
          >
            + Add product
          </button>
        </div>
      </div>

      {importResult && (
        <div className="rounded-lg border border-base-700 bg-base-800/50 p-3 mb-6 text-sm">
          <span className="text-good">{importResult.created} product(s) imported.</span>
          {importResult.skipped.length > 0 && (
            <div className="mt-1 text-base-400 text-xs">
              {importResult.skipped.length} row(s) skipped:{" "}
              {importResult.skipped.map((s) => `row ${s.row}: ${s.reason}`).join("; ")}
            </div>
          )}
        </div>
      )}

      <ProductFilters
        categories={categories ?? []}
        search={search}
        categoryId={categoryId}
        inStockOnly={inStockOnly}
        onChange={(next) => {
          setSearch(next.search);
          setCategoryId(next.categoryId);
          setInStockOnly(next.inStockOnly);
        }}
      />

      {isLoading ? (
        <p className="text-base-400 text-sm">Loading products...</p>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-700 p-10 text-center text-base-300">
          No products yet. Add your first one to get started.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} businessSlug={businessSlug!} product={product} />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="rounded-lg border border-base-700 px-4 py-2 text-sm hover:bg-base-700 transition-colors disabled:opacity-60"
              >
                {isFetchingNextPage ? "Loading..." : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

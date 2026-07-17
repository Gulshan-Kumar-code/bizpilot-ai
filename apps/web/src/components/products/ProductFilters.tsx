import { useEffect, useState } from "react";
import type { Category } from "../../services/product.service";

interface Props {
  categories: Category[];
  search: string;
  categoryId: string;
  inStockOnly: boolean;
  onChange: (next: { search: string; categoryId: string; inStockOnly: boolean }) => void;
}

export function ProductFilters({ categories, search, categoryId, inStockOnly, onChange }: Props) {
  const [localSearch, setLocalSearch] = useState(search);

  // Debounce search input so we don't fire a request on every keystroke.
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (localSearch !== search) onChange({ search: localSearch, categoryId, inStockOnly });
    }, 350);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch]);

  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <input
        placeholder="Search by name, SKU, barcode..."
        value={localSearch}
        onChange={(e) => setLocalSearch(e.target.value)}
        className="flex-1 min-w-[200px] rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
      />

      <select
        value={categoryId}
        onChange={(e) => onChange({ search, categoryId: e.target.value, inStockOnly })}
        className="rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-2 text-sm text-base-200 px-3 py-2 rounded-lg bg-base-800 border border-base-700">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => onChange({ search, categoryId, inStockOnly: e.target.checked })}
        />
        In stock only
      </label>
    </div>
  );
}

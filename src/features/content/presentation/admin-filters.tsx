import { publicationStatusLabels } from "../domain/presentation";
import type { z } from "zod";
import type { adminContentFilterSchema } from "../domain/filters";

export function AdminContentFilters({
  filters,
}: {
  filters: z.infer<typeof adminContentFilterSchema>;
}) {
  return (
    <form className="catalog-filters">
      <label>
        جست‌وجو
        <input className="ui-input" name="q" defaultValue={filters.q} />
      </label>
      <label>
        وضعیت
        <select
          className="ui-select"
          name="status"
          defaultValue={filters.status}
        >
          <option value="ALL">همه</option>
          {Object.entries(publicationStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button className="ui-button ui-button--primary ui-button--small">
        اعمال فیلتر
      </button>
    </form>
  );
}

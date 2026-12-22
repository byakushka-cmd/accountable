import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyState } from "./EmptyState";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
});

export type Column<T> = {
  key: string;
  header: string;
  value: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
};

type Props<T extends { id: number }> = {
  rows: T[];
  columns: Column<T>[];
  search: string;
  onSearch: (value: string) => void;
  initialSort: { id: string; desc: boolean };
  emptyMessage: string;
  addLabel: string;
  onAdd: () => void;
  onOpen: (row: T) => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  rowClass?: (row: T) => string;
  extraSearch?: ReactNode;
};

export function DataTable<T extends { id: number }>({
  rows,
  columns,
  search,
  onSearch,
  initialSort,
  emptyMessage,
  addLabel,
  onAdd,
  onOpen,
  onEdit,
  onDelete,
  rowClass,
  extraSearch,
}: Props<T>) {
  const data = useMemo(() => rows, [rows]);
  const tableColumns = useMemo(
    () =>
      columns.map((column) => ({
        id: column.key,
        accessorFn: (row: T) => column.value(row) ?? "",
        header: column.header,
        cell: (info: { row: { original: T } }) =>
          column.render
            ? column.render(info.row.original)
            : String(column.value(info.row.original) ?? ""),
      })),
    [columns],
  );
  const [sorting, setSorting] = useState([initialSort]);
  const table = useTable({
    features,
    data,
    columns: tableColumns,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    globalFilterFn: "includesString",
  });

  const visible = table.getRowModel().rows;

  return (
    <div className="panel">
      <div className="toolbar">
        <input
          aria-label="Search"
          placeholder="Search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
        {extraSearch}
        <button className="btn btn-primary" type="button" onClick={onAdd}>
          {addLabel}
        </button>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          message={emptyMessage}
          actionLabel={addLabel}
          onAction={onAdd}
        />
      ) : visible.length === 0 ? (
        <EmptyState message={`No matches for "${search}".`} />
      ) : (
        <table className="table">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                    {header.column.getIsSorted() === "asc" ? " ↑" : null}
                    {header.column.getIsSorted() === "desc" ? " ↓" : null}
                  </th>
                ))}
                <th> </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr
                key={row.id}
                className={rowClass?.(row.original)}
                onClick={() => onOpen(row.original)}
              >
                {row.getAllCells().map((cell) => (
                  <td key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
                <td>
                  <button
                    className="btn"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onEdit(row.original);
                    }}
                  >
                    Edit
                  </button>{" "}
                  <button
                    className="btn"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete(row.original);
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

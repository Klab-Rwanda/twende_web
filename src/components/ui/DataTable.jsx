import { useMemo, useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { EmptyState, ErrorState, Skeleton } from "./Feedback.jsx";

export function DataTable({
    columns,
    rows,
    query,
    onRowClick,
    empty,
    rowKey = (r) => r.id,
    dense = false,
    bulkActions,
    pageSize = 25,
}) {
    const [selected, setSelected] = useState(() => new Set());
    const [sort, setSort] = useState({ key: null, dir: "asc" });
    const [page, setPage] = useState(0);
    const [expanded, setExpanded] = useState(() => new Set());

    const rawData = useMemo(() => rows ?? query?.data ?? [], [rows, query?.data]);

    const sortedData = useMemo(() => {
        if (!sort.key) return rawData;
        const col = columns.find((c) => c.key === sort.key);
        if (!col?.sortValue) return rawData;
        const copy = [...rawData];
        copy.sort((a, b) => {
            const va = col.sortValue(a);
            const vb = col.sortValue(b);
            if (va == null && vb == null) return 0;
            if (va == null) return 1;
            if (vb == null) return -1;
            const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
            return sort.dir === "asc" ? cmp : -cmp;
        });
        return copy;
    }, [rawData, sort, columns]);

    if (query?.isLoading) {
        return (
            <div className="flex flex-col gap-2 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                ))}
            </div>
        );
    }
    if (query?.isError) return <ErrorState error={query.error} onRetry={query.refetch} />;
    if (rawData.length === 0) return empty ?? <EmptyState title="Nothing here yet" />;

    const pad = dense ? "px-3 py-2" : "px-5 py-3.5";
    const visibleIds = sortedData.map((r, i) => rowKey(r, i));
    const visibleIdSet = new Set(visibleIds);
    const activeSelected = new Set([...selected].filter((id) => visibleIdSet.has(id)));
    const selectedRows = bulkActions ? sortedData.filter((r, i) => activeSelected.has(rowKey(r, i))) : [];
    const allChecked = !!bulkActions && visibleIds.length > 0 && visibleIds.every((id) => activeSelected.has(id));

    const maxPage = pageSize > 0 ? Math.max(0, Math.ceil(sortedData.length / pageSize) - 1) : 0;
    const safePage = Math.min(page, maxPage);
    const pagedData = pageSize > 0 ? sortedData.slice(safePage * pageSize, (safePage + 1) * pageSize) : sortedData;

    const clear = () => setSelected(new Set());
    const toggleAll = () => setSelected(allChecked ? new Set() : new Set(visibleIds));
    const toggleOne = (id) =>
        setSelected((s) => {
            const next = new Set([...s].filter((x) => visibleIdSet.has(x)));
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const toggleExpand = (id) =>
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const toggleSort = (c) => {
        if (!c.sortValue) return;
        setPage(0);
        setSort((prev) => {
            if (prev.key !== c.key) return { key: c.key, dir: "asc" };
            if (prev.dir === "asc") return { key: c.key, dir: "desc" };
            return { key: null, dir: "asc" };
        });
    };

    const mobilePrimaryCols = columns.filter((c) => !c.hideOnMobile);
    const mobileHiddenCols = columns.filter((c) => c.hideOnMobile);

    return (
        <>
            {bulkActions && selectedRows.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sunken/70 px-4 py-2.5 md:px-5">
                    <span className="text-xs font-semibold text-ink">{selectedRows.length} selected</span>
                    <div className="flex flex-wrap items-center gap-2">
                        {bulkActions(selectedRows, clear)}
                        <button type="button" onClick={clear} className="text-xs font-medium text-muted hover:text-ink cursor-pointer">
                            Clear
                        </button>
                    </div>
                </div>
            )}

            <div className="hidden overflow-x-auto md:block scroll-thin">
                <table className="w-full border-collapse text-left text-sm">
                    <thead className="sticky top-0 z-[1] bg-surface">
                        <tr className="border-b border-line">
                            {bulkActions && (
                                <th className="w-10 pl-5 pr-2 py-3">
                                    <input type="checkbox" aria-label="Select all rows" checked={allChecked} onChange={toggleAll} className="size-4 accent-amber cursor-pointer" />
                                </th>
                            )}
                            {columns.map((c) => {
                                const isSorted = sort.key === c.key;
                                return (
                                    <th
                                        key={c.key}
                                        scope="col"
                                        aria-sort={c.sortValue ? (isSorted ? (sort.dir === "asc" ? "ascending" : "descending") : "none") : undefined}
                                        className={`${pad} text-xs font-normal text-muted whitespace-nowrap ${
                                            c.align === "right" ? "text-right" : ""
                                        }`}
                                    >
                                        {c.sortValue ? (
                                            <button
                                                type="button"
                                                onClick={() => toggleSort(c)}
                                                className={`inline-flex items-center gap-1 hover:text-ink cursor-pointer ${
                                                    c.align === "right" ? "flex-row-reverse" : ""
                                                }`}
                                            >
                                                <span>{c.header}</span>
                                                {isSorted &&
                                                    (sort.dir === "asc" ? (
                                                        <ArrowUpIcon className="size-3 text-amber" aria-hidden />
                                                    ) : (
                                                        <ArrowDownIcon className="size-3 text-amber" aria-hidden />
                                                    ))}
                                            </button>
                                        ) : (
                                            c.header
                                        )}
                                    </th>
                                );
                            })}
                            {onRowClick && <th className="w-8" aria-hidden />}
                        </tr>
                    </thead>
                    <tbody>
                        {pagedData.map((row, idx) => {
                            const id = rowKey(row, safePage * (pageSize || 0) + idx);
                            return (
                            <tr
                                key={id}
                                onClick={onRowClick ? () => onRowClick(row) : undefined}
                                onKeyDown={
                                    onRowClick
                                        ? (e) => {
                                              if (e.key === "Enter" || e.key === " ") {
                                                  e.preventDefault();
                                                  onRowClick(row);
                                              }
                                          }
                                        : undefined
                                }
                                tabIndex={onRowClick ? 0 : undefined}
                                className={`border-t border-line first:border-t-0 transition-colors ${onRowClick ? "cursor-pointer hover:bg-sunken focus:bg-sunken" : ""}`}
                            >
                                {bulkActions && (
                                    <td className="w-10 pl-5 pr-2 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                                        <input
                                            type="checkbox"
                                            aria-label="Select row"
                                            checked={activeSelected.has(id)}
                                            onChange={() => toggleOne(id)}
                                            className="size-4 accent-amber cursor-pointer"
                                        />
                                    </td>
                                )}
                                {columns.map((c) => (
                                    <td
                                        key={c.key}
                                        className={`${pad} align-middle text-ink ${c.align === "right" ? "text-right tabular" : ""} ${
                                            c.className ?? ""
                                        }`}
                                    >
                                        {c.cell(row)}
                                    </td>
                                ))}
                                {onRowClick && (
                                    <td className="pr-4 text-muted/60">
                                        <CaretRightIcon className="size-4" aria-hidden />
                                    </td>
                                )}
                            </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
                {pagedData.map((row, idx) => {
                    const id = rowKey(row, safePage * (pageSize || 0) + idx);
                    const isOpen = expanded.has(id);
                    return (
                        <li key={id} className="px-4 py-3">
                            <div className="flex items-start gap-3">
                                {bulkActions && (
                                    <input
                                        type="checkbox"
                                        aria-label="Select row"
                                        checked={activeSelected.has(id)}
                                        onChange={() => toggleOne(id)}
                                        className="mt-1 size-4 shrink-0 accent-amber cursor-pointer"
                                    />
                                )}
                                <div
                                    role={onRowClick ? "button" : undefined}
                                    tabIndex={onRowClick ? 0 : undefined}
                                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                                    onKeyDown={
                                        onRowClick
                                            ? (e) => {
                                                  if (e.key === "Enter" || e.key === " ") {
                                                      e.preventDefault();
                                                      onRowClick(row);
                                                  }
                                              }
                                            : undefined
                                    }
                                    className={`flex min-w-0 flex-1 flex-col gap-1.5 ${onRowClick ? "cursor-pointer active:bg-sunken" : ""}`}
                                >
                                    {mobilePrimaryCols.map((c, i) => (
                                        <div key={c.key} className="flex items-center justify-between gap-3 text-sm">
                                            {i > 0 && <span className="text-muted">{c.header}</span>}
                                            <span className={`${i === 0 ? "font-semibold" : "text-right"} min-w-0 text-ink`}>
                                                {c.cell(row)}
                                            </span>
                                        </div>
                                    ))}
                                    {!onRowClick && isOpen &&
                                        mobileHiddenCols.map((c) => (
                                            <div key={c.key} className="flex items-center justify-between gap-3 text-xs">
                                                <span className="text-muted">{c.header}</span>
                                                <span className="min-w-0 text-right text-ink">{c.cell(row)}</span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                            {!onRowClick && mobileHiddenCols.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => toggleExpand(id)}
                                    className="mt-2 text-xs font-medium text-link hover:underline cursor-pointer"
                                >
                                    {isOpen ? "Hide details" : `More details (${mobileHiddenCols.length})`}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>

            {pageSize > 0 && sortedData.length > pageSize && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted md:px-5">
                    <span className="tabular">
                        Showing {safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, sortedData.length)} of {sortedData.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            disabled={safePage === 0}
                            onClick={() => setPage((p) => Math.max(0, p - 1))}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2.5 text-ink hover:bg-sunken disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                            <CaretLeftIcon className="size-3.5" aria-hidden /> Prev
                        </button>
                        <button
                            type="button"
                            disabled={safePage >= maxPage}
                            onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2.5 text-ink hover:bg-sunken disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                            Next <CaretRightIcon className="size-3.5" aria-hidden />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

export function Toolbar({ children, className = "" }) {
    return (
        <div className={`flex flex-wrap items-end gap-3 border-b border-line px-5 py-4 ${className}`}>{children}</div>
    );
}

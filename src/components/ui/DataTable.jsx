import { useState } from "react";
import { CaretRightIcon } from "@phosphor-icons/react";
import { EmptyState, ErrorState, Skeleton } from "./Feedback.jsx";


export function DataTable({ columns, rows, query, onRowClick, empty, rowKey = (r) => r.id, dense = false, bulkActions }) {
    const [selected, setSelected] = useState(() => new Set());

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
    const data = rows ?? query?.data ?? [];
    if (data.length === 0) return empty ?? <EmptyState title="Nothing here yet" />;

    const pad = dense ? "px-3 py-2" : "px-5 py-3.5";
    const visibleIds = data.map((r) => rowKey(r));
    const selectedRows = bulkActions ? data.filter((r) => selected.has(rowKey(r))) : [];
    const allChecked = !!bulkActions && visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
    const clear = () => setSelected(new Set());
    const toggleAll = () => setSelected(allChecked ? new Set() : new Set(visibleIds));
    const toggleOne = (id) =>
        setSelected((s) => {
            const next = new Set(s);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    return (
        <>
            {bulkActions && selectedRows.length > 0 && (
                <div className="hidden items-center justify-between gap-3 border-b border-line bg-sunken/70 px-5 py-2.5 md:flex">
                    <span className="text-xs font-semibold text-ink">{selectedRows.length} selected</span>
                    <div className="flex items-center gap-2">
                        {bulkActions(selectedRows, clear)}
                        <button type="button" onClick={clear} className="text-xs font-medium text-muted hover:text-ink cursor-pointer">
                            Clear
                        </button>
                    </div>
                </div>
            )}

            <div className="hidden overflow-x-auto md:block scroll-thin">
                <table className="w-full border-collapse text-left text-sm">
                    <thead>
                        <tr className="border-b border-line">
                            {bulkActions && (
                                <th className="w-10 pl-5 pr-2 py-3">
                                    <input type="checkbox" aria-label="Select all rows" checked={allChecked} onChange={toggleAll} className="size-4 accent-amber cursor-pointer" />
                                </th>
                            )}
                            {columns.map((c) => (
                                <th
                                    key={c.key}
                                    scope="col"
                                    className={`${pad} text-xs font-normal text-muted whitespace-nowrap ${
                                        c.align === "right" ? "text-right" : ""
                                    }`}
                                >
                                    {c.header}
                                </th>
                            ))}
                            {onRowClick && <th className="w-8" aria-hidden />}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((row) => (
                            <tr
                                key={rowKey(row)}
                                onClick={onRowClick ? () => onRowClick(row) : undefined}
                                onKeyDown={
                                    onRowClick ? (e) => (e.key === "Enter" || e.key === " ") && onRowClick(row) : undefined
                                }
                                tabIndex={onRowClick ? 0 : undefined}
                                className={`border-t border-line first:border-t-0 transition-colors ${onRowClick ? "cursor-pointer hover:bg-sunken focus:bg-sunken" : ""}`}
                            >
                                {bulkActions && (
                                    <td className="w-10 pl-5 pr-2 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                                        <input
                                            type="checkbox"
                                            aria-label="Select row"
                                            checked={selected.has(rowKey(row))}
                                            onChange={() => toggleOne(rowKey(row))}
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
                        ))}
                    </tbody>
                </table>
            </div>


            <ul className="divide-y divide-line md:hidden">
                {data.map((row) => (
                    <li key={rowKey(row)}>
                        <div
                            role={onRowClick ? "button" : undefined}
                            tabIndex={onRowClick ? 0 : undefined}
                            onClick={onRowClick ? () => onRowClick(row) : undefined}
                            className={`flex flex-col gap-1.5 px-4 py-3 ${onRowClick ? "cursor-pointer active:bg-sunken" : ""}`}
                        >
                            {columns
                                .filter((c) => !c.hideOnMobile)
                                .map((c, i) => (
                                    <div key={c.key} className="flex items-center justify-between gap-3 text-sm">
                                        {i > 0 && <span className="text-muted">{c.header}</span>}
                                        <span className={`${i === 0 ? "font-semibold" : "text-right"} min-w-0 text-ink`}>
                                            {c.cell(row)}
                                        </span>
                                    </div>
                                ))}
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
}

export function Toolbar({ children, className = "" }) {
    return (
        <div className={`flex flex-wrap items-end gap-3 border-b border-line px-5 py-4 ${className}`}>{children}</div>
    );
}

import { useState } from "react";
import Icon from "./Icon";

// Generic responsive table with client-side pagination.
// columns: [{ header, render(row), className?, align? }]
//   className "num" right-aligns numbers, "actions" right-aligns buttons.
// On phones each row becomes a card (data-label shows the column header).
export default function DataTable({ columns, rows, rowKey = (r) => r.id, pageSize = 10, empty }) {
    const [pageState, setPageState] = useState({ page: 1, size: rows.length });

    // Reset to the first page whenever the number of rows changes (search/filter)
    const page = pageState.size === rows.length ? pageState.page : 1;

    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    const safePage = Math.min(page, pageCount);
    const start = (safePage - 1) * pageSize;
    const visible = rows.slice(start, start + pageSize);

    const goTo = (p) => setPageState({ page: p, size: rows.length });

    if (rows.length === 0) return empty || null;

    return (
        <>
            <div className="table-wrap">
                <table className="table responsive">
                    <thead>
                        <tr>
                            {columns.map((c, i) => (
                                <th key={i} className={c.className}>{c.header}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visible.map((row) => (
                            <tr key={rowKey(row)}>
                                {columns.map((c, i) => (
                                    <td key={i} data-label={c.header} className={c.className}>
                                        {c.render(row)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {rows.length > pageSize && (
                <div className="pagination">
                    <span>
                        Showing {start + 1}–{Math.min(start + pageSize, rows.length)} of {rows.length}
                    </span>

                    <div className="pager">
                        <button
                            type="button"
                            className="icon-btn"
                            onClick={() => goTo(safePage - 1)}
                            disabled={safePage === 1}
                            aria-label="Previous page"
                        >
                            <Icon name="chevron-left" size={18} />
                        </button>

                        <span>Page {safePage} of {pageCount}</span>

                        <button
                            type="button"
                            className="icon-btn"
                            onClick={() => goTo(safePage + 1)}
                            disabled={safePage === pageCount}
                            aria-label="Next page"
                        >
                            <Icon name="chevron-right" size={18} />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

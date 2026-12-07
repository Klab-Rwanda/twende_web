import { useCallback, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "@phosphor-icons/react";
import { Button, IconButton } from "./Button.jsx";

let openModalCount = 0;
let savedBodyOverflow = "";

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, description, children, footer, size = "md", dirty = false }) {
    const panelRef = useRef(null);
    const titleId = useId();

    const closeRef = useRef(onClose);
    const dirtyRef = useRef(dirty);
    useEffect(() => {
        closeRef.current = onClose;
        dirtyRef.current = dirty;
    });

    const requestClose = useCallback(() => {
        if (dirtyRef.current && !window.confirm("Discard unsaved changes?")) return;
        closeRef.current?.();
    }, []);

    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement;
        openModalCount += 1;
        if (openModalCount === 1) {
            savedBodyOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
        }

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                requestClose();
                return;
            }
            if (e.key !== "Tab" || !panelRef.current) return;
            const focusable = Array.from(panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
                (el) => el.offsetParent !== null
            );
            if (focusable.length === 0) {
                e.preventDefault();
                panelRef.current.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", onKey);
        const firstInput = panelRef.current?.querySelector(
            "input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([data-close]):not([disabled]), a[href]"
        );
        (firstInput || panelRef.current)?.focus();

        return () => {
            document.removeEventListener("keydown", onKey);
            openModalCount = Math.max(0, openModalCount - 1);
            if (openModalCount === 0) {
                document.body.style.overflow = savedBodyOverflow;
            }
            previous?.focus?.();
        };
    }, [open, requestClose]);

    if (!open) return null;
    const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
            <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={requestClose} aria-hidden />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className={`relative flex max-h-[92vh] w-full ${width} flex-col rounded-t-2xl bg-raised shadow-lg outline-none sm:rounded-2xl`}
            >
                <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-2 md:px-6">
                    <div>
                        <h2 id={titleId} className="t-h3">
                            {title}
                        </h2>
                        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
                    </div>
                    <IconButton label="Close" icon={XIcon} onClick={requestClose} data-close className="-mr-2 -mt-1" />
                </div>
                <div className="overflow-y-auto px-5 py-5 md:px-6">{children}</div>
                {footer && (
                    <div className="flex flex-wrap justify-end gap-2 rounded-b-2xl border-t border-line bg-sunken/60 px-5 py-4 md:px-6">{footer}</div>
                )}
            </div>
        </div>,
        document.body
    );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", danger, loading }) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="text-sm text-ink">{children}</div>
        </Modal>
    );
}

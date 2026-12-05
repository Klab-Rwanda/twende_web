import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "@phosphor-icons/react";
import { Button, IconButton } from "./Button.jsx";


export function Modal({ open, onClose, title, description, children, footer, size = "md" }) {
    const panelRef = useRef(null);

    const closeRef = useRef(onClose);
    useEffect(() => {
        closeRef.current = onClose;
    });

    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement;
        const onKey = (e) => e.key === "Escape" && closeRef.current?.();
        document.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        const first = panelRef.current?.querySelector("input, select, textarea, button:not([data-close])");
        (first || panelRef.current)?.focus();
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
            previous?.focus?.();
        };
    }, [open]);

    if (!open) return null;
    const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
            <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                tabIndex={-1}
                className={`relative flex max-h-[92vh] w-full ${width} flex-col rounded-t-2xl bg-raised shadow-lg outline-none sm:rounded-2xl`}
            >
                <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-2 md:px-6">
                    <div>
                        <h2 id="modal-title" className="t-h3">
                            {title}
                        </h2>
                        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
                    </div>
                    <IconButton label="Close" icon={XIcon} onClick={onClose} data-close className="-mr-2 -mt-1" />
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
            <div className="text-[15px] text-ink">{children}</div>
        </Modal>
    );
}

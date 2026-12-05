import { useState } from "react";
import toast from "react-hot-toast";
import { FilePdfIcon } from "@phosphor-icons/react";
import { apiError, openFile } from "../lib/http.js";
import { Button, IconButton } from "./ui/Button.jsx";


export default function PdfButton({ path, filename, children = "PDF", iconOnly = false, ...props }) {
    const [busy, setBusy] = useState(false);
    const open = async (e) => {
        e?.stopPropagation?.();
        setBusy(true);
        try {
            await openFile(path, filename);
        } catch (err) {
            toast.error(apiError(err));
        } finally {
            setBusy(false);
        }
    };
    if (iconOnly) return <IconButton label={children} icon={FilePdfIcon} onClick={open} disabled={busy} {...props} />;
    return (
        <Button variant="ghost" icon={FilePdfIcon} loading={busy} onClick={open} {...props}>
            {children}
        </Button>
    );
}

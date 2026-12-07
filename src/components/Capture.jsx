import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
    ArrowCounterClockwiseIcon,
    CameraIcon,
    CheckIcon,
    EraserIcon,
    SpinnerGapIcon,
    TrashIcon,
    UploadSimpleIcon,
} from "@phosphor-icons/react";
import { uploadFile } from "../api/files.js";
import { apiError } from "../lib/http.js";
import { Button } from "./ui/Button.jsx";


async function compress(file, maxSide = 1600, quality = 0.8) {
    if (!file.type.startsWith("image/")) return file;
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return file;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

async function uploadPhoto(file) {
    return uploadFile(await compress(file));
}

function PhotoTile({ label, url, busy, onPick, onClear }) {
    const inputRef = useRef(null);
    return (
        <div className="flex flex-col gap-1.5">
            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className={`group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md border-2 transition cursor-pointer ${
                    url ? "border-success" : "border-dashed border-line-strong bg-sunken hover:border-focus"
                }`}
            >
                {url ? (
                    <img src={url} alt={label} className="size-full object-cover" />
                ) : busy ? (
                    <SpinnerGapIcon className="size-6 animate-spin text-muted" aria-hidden />
                ) : (
                    <span className="flex flex-col items-center gap-1 text-muted">
                        <CameraIcon className="size-6" aria-hidden />
                        <span className="text-xs font-medium">Take photo</span>
                    </span>
                )}
                {url && (
                    <span className="absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center rounded-full bg-success text-white dark:text-navy">
                        <CheckIcon className="size-4" aria-hidden />
                    </span>
                )}
            </button>
            <div className="flex items-center justify-between gap-1">
                <span className="truncate text-sm font-medium text-ink">{label}</span>
                {url && onClear && (
                    <button type="button" onClick={onClear} className="text-muted hover:text-danger cursor-pointer" aria-label={`Remove ${label} photo`}>
                        <TrashIcon className="size-4" />
                    </button>
                )}
            </div>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) onPick(file);
                }}
            />
        </div>
    );
}


export function PhotoSlots({ slots, value = {}, onChange, columnsClass = "grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" }) {
    const [busy, setBusy] = useState({});
    const pick = async (key, file) => {
        setBusy((b) => ({ ...b, [key]: true }));
        try {
            const url = await uploadPhoto(file);
            onChange({ ...value, [key]: url });
        } catch (e) {
            toast.error(apiError(e, "Photo upload failed."));
        } finally {
            setBusy((b) => ({ ...b, [key]: false }));
        }
    };
    return (
        <div className={`grid ${columnsClass}`}>
            {slots.map(([key, label]) => (
                <PhotoTile
                    key={key}
                    label={label}
                    url={value[key]}
                    busy={busy[key]}
                    onPick={(f) => pick(key, f)}
                    onClear={() => {
                        const next = { ...value };
                        delete next[key];
                        onChange(next);
                    }}
                />
            ))}
        </div>
    );
}


export function PhotoList({ value = [], onChange, max = 12, label = "Add photo" }) {
    const [busy, setBusy] = useState(false);
    const inputRef = useRef(null);
    const add = async (files) => {
        const remaining = max - value.length;
        if (remaining <= 0) {
            toast.error(`Maximum of ${max} photos reached.`);
            return;
        }
        const batch = files.slice(0, remaining);
        if (files.length > remaining) {
            toast.error(`Only ${remaining} more photo${remaining === 1 ? "" : "s"} can be added (max ${max}).`);
        }
        setBusy(true);
        try {
            const urls = [];
            for (const f of batch) urls.push(await uploadPhoto(f));
            onChange([...value, ...urls].slice(0, max));
        } catch (e) {
            toast.error(apiError(e, "Photo upload failed."));
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="flex flex-wrap gap-3">
            {value.map((url, i) => (
                <div key={`${url}-${i}`} className="relative size-24 overflow-hidden rounded-md border border-line">
                    <img src={url} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                    <button
                        type="button"
                        onClick={() => onChange(value.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-full bg-navy/80 text-white cursor-pointer"
                        aria-label={`Remove photo ${i + 1}`}
                    >
                        <TrashIcon className="size-3.5" />
                    </button>
                </div>
            ))}
            {value.length < max && (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="flex size-24 flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-line-strong bg-sunken text-muted hover:border-focus cursor-pointer"
                >
                    {busy ? <SpinnerGapIcon className="size-5 animate-spin" /> : <CameraIcon className="size-5" />}
                    <span className="text-xs font-medium">{label}</span>
                </button>
            )}
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    if (files.length) add(files);
                }}
            />
        </div>
    );
}


export function FileUpload({ value, onChange, accept = "image/*,application/pdf", label = "Upload file" }) {
    const [busy, setBusy] = useState(false);
    const inputRef = useRef(null);
    return (
        <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" icon={UploadSimpleIcon} loading={busy} onClick={() => inputRef.current?.click()}>
                {value ? "Replace" : label}
            </Button>
            {value && (
                <a href={value} target="_blank" rel="noreferrer" className="text-sm font-medium text-link underline">
                    View file
                </a>
            )}
            <input
                ref={inputRef}
                type="file"
                accept={accept}
                className="sr-only"
                tabIndex={-1}
                onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setBusy(true);
                    try {
                        onChange(await uploadPhoto(file));
                    } catch (err) {
                        toast.error(apiError(err, "Upload failed."));
                    } finally {
                        setBusy(false);
                    }
                }}
            />
        </div>
    );
}


export const SignaturePad = forwardRef(function SignaturePad({ value, onChange, label = "Customer signature" }, ref) {
    const canvasRef = useRef(null);
    const drawing = useRef(false);
    const [dirty, setDirty] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || value) return undefined;

        const configure = () => {
            const ratio = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            const targetW = Math.max(1, Math.round(rect.width * ratio));
            const targetH = Math.max(1, Math.round(rect.height * ratio));
            if (canvas.width === targetW && canvas.height === targetH) return;

            let backup = null;
            if (canvas.width > 0 && canvas.height > 0) {
                backup = document.createElement("canvas");
                backup.width = canvas.width;
                backup.height = canvas.height;
                backup.getContext("2d").drawImage(canvas, 0, 0);
            }

            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            if (backup) {
                ctx.drawImage(backup, 0, 0, backup.width, backup.height, 0, 0, targetW, targetH);
            }
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.lineWidth = 2.2;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "#0E1E33";
        };

        configure();
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(configure) : null;
        ro?.observe(canvas);
        return () => ro?.disconnect();
    }, [value]);

    const point = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        return [e.clientX - rect.left, e.clientY - rect.top];
    };
    const down = (e) => {
        e.preventDefault();
        canvasRef.current.setPointerCapture(e.pointerId);
        drawing.current = true;
        const ctx = canvasRef.current.getContext("2d");
        ctx.beginPath();
        ctx.moveTo(...point(e));
    };
    const move = (e) => {
        if (!drawing.current) return;
        const ctx = canvasRef.current.getContext("2d");
        ctx.lineTo(...point(e));
        ctx.stroke();
        setDirty(true);
    };
    const up = () => (drawing.current = false);
    const clear = () => {
        const c = canvasRef.current;
        const ctx = c.getContext("2d");
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.restore();
        setDirty(false);
    };
    const save = async () => {
        if (value) return value;
        if (!dirty || !canvasRef.current) return null;
        setBusy(true);
        try {
            const blob = await new Promise((r) => canvasRef.current.toBlob(r, "image/png"));
            const url = await uploadFile(new File([blob], "signature.png", { type: "image/png" }));
            setDirty(false);
            onChange(url);
            return url;
        } catch (e) {
            toast.error(apiError(e, "Could not save the signature."));
            return null;
        } finally {
            setBusy(false);
        }
    };

    useImperativeHandle(ref, () => ({
        hasDirtyStrokes: () => dirty && !value,
        ensureSaved: save,
    }));

    if (value) {
        return (
            <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-ink">{label}</p>
                <div className="flex items-center gap-4 rounded-md border border-success bg-white p-2">
                    <img src={value} alt="Signature" className="h-20" />
                </div>
                <div>
                    <Button size="sm" variant="ghost" icon={ArrowCounterClockwiseIcon} onClick={() => { setDirty(false); onChange(null); }}>
                        Sign again
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-ink">{label}</p>

            <canvas
                ref={canvasRef}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerLeave={up}
                className="h-44 w-full touch-none rounded-md border-2 border-dashed border-line-strong bg-white"
                aria-label={`${label} pad. Sign with a finger or mouse.`}
            />
            <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="ghost" icon={EraserIcon} onClick={clear} disabled={!dirty}>
                    Clear
                </Button>
                <Button size="sm" variant="secondary" icon={CheckIcon} onClick={save} disabled={!dirty} loading={busy}>
                    Use this signature
                </Button>
                {dirty && <span className="text-xs text-muted">Unsaved strokes will be saved on submit.</span>}
            </div>
        </div>
    );
});

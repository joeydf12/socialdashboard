"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, Image as ImageIcon, MessageCircle, X } from "lucide-react";

// `makeImage` runs as soon as the dialog opens: phones only allow sharing
// directly after a tap, so the file has to be ready before that tap.
export default function ShareDialog({ title, text, makeImage, onClose, children }) {
  const ref = useRef(null);
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState(null);
  const [note, setNote] = useState("");

  useEffect(() => { ref.current?.showModal(); }, []);

  useEffect(() => {
    if (!makeImage) return undefined;
    let active = true;
    let objectUrl;
    setFile(null);
    makeImage().then((f) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(f);
      setFile(f);
      setUrl(objectUrl);
    }).catch(() => active && setNote("De afbeelding maken lukt niet. Deel het rapport als tekst."));
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [makeImage]);

  const canShareFile = file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  async function shareFile() {
    try {
      // File only: on iPhone, WhatsApp drops one of the two when text comes along.
      await navigator.share({ files: [file] });
    } catch (err) {
      if (err.name !== "AbortError") setNote("Delen lukt niet. Download de afbeelding.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Tekst gekopieerd. Plak hem in de groepsapp.");
    } catch {
      setNote("Kopiëren lukt niet. Selecteer de tekst hieronder zelf.");
    }
  }

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-label={title}>
      <div className="dialog-body">
        <div className="row between">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Sluiten" onClick={() => ref.current.close()}><X size={20} /></button>
        </div>
        {children}
        <div className="share-actions">
          <a className="btn primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
            <MessageCircle size={18} /> Tekst naar WhatsApp
          </a>
          {makeImage && (canShareFile
            ? <button className="btn" onClick={shareFile}><ImageIcon size={18} /> Afbeelding delen</button>
            : <a className="btn" href={url || undefined} download="social-media-rapport.png" aria-disabled={!url}><Download size={18} /> Afbeelding downloaden</a>)}
          <button className="btn" onClick={copy}><Copy size={18} /> Tekst kopiëren</button>
        </div>
        <p className="note" role="status">{note}</p>
        {makeImage && url && <img className="share-preview" src={url} alt="Voorbeeld van het rapport" />}
        <pre className="share-text">{text}</pre>
      </div>
    </dialog>
  );
}

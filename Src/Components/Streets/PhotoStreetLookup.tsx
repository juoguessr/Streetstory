import { useEffect, useRef, useState } from "react";
import { Camera, ImageUp, LoaderCircle, RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ocrLanguage, streetCandidatesFromOcr } from "@/lib/streets/street-photo";

async function reducedImage(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== "function") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) { bitmap.close(); return file; }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) { bitmap.close(); return file; }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", 0.9));
}

export default function PhotoStreetLookup({ lang, onResolve, onClose }: {
  lang: "fr" | "en" | "local";
  onResolve: (name: string) => void;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [candidates, setCandidates] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const request = useRef(0);
  const previewRef = useRef<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camera, setCamera] = useState<"off" | "starting" | "live" | "unavailable">("off");
  const alive = useRef(true);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) { setCamera("unavailable"); return; }
    setCamera("starting");
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (!alive.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      stopCamera();
      streamRef.current = stream;
      setCamera("live");
    } catch {
      if (alive.current) setCamera("unavailable");
    }
  }

  useEffect(() => {
    const video = videoRef.current;
    if (camera === "live" && video && streamRef.current) { video.srcObject = streamRef.current; void video.play().catch(() => undefined); }
  }, [camera]);

  useEffect(() => { alive.current = true; void startCamera(); return () => { alive.current = false; request.current++; stopCamera(); if (previewRef.current) URL.revokeObjectURL(previewRef.current); }; }, []);

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => { if (blob) { stopCamera(); setCamera("off"); void readPhoto(blob); } }, "image/jpeg", 0.92);
  }

  function retake() {
    request.current++;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreview(null);
    setReading(false);
    setName("");
    setCandidates([]);
    void startCamera();
  }

  async function readPhoto(file: Blob) {
    const id = ++request.current;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setPreview(url);
    setReading(true);
    setProgress(0);
    setError("");
    setName("");
    setCandidates([]);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(ocrLanguage(lang), 1, {
        logger: (message) => { if (id === request.current && message.status === "recognizing text") setProgress(Math.round(message.progress * 100)); },
      });
      try {
        if (id !== request.current) return;
        const image = await reducedImage(file);
        if (id !== request.current) return;
        const result = await worker.recognize(image);
        if (id !== request.current) return;
        const found = streetCandidatesFromOcr(result.data.text);
        setCandidates(found);
        setName(found[0] ?? "");
        if (!found.length) setError("Aucun nom lisible. Vous pouvez le saisir ou corriger le texte ci-dessous.");
      } finally {
        await worker.terminate();
      }
    } catch {
      if (id === request.current) setError("La lecture automatique a échoué. Essayez une photo plus nette ou saisissez le nom vous-même.");
    } finally {
      if (id === request.current) setReading(false);
    }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="photo-title" onClick={onClose}>
    <section className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto border border-rule bg-card text-card-foreground shadow-xl" onClick={(event) => event.stopPropagation()}>
      <header className="flex items-start justify-between gap-3 border-b border-rule p-4">
        <div><p className="kicker text-accent">Plaque de rue</p><h2 id="photo-title" className="font-headline text-2xl font-black">Photographier un nom</h2></div>
        <Button variant="ghost" size="icon" aria-label="Fermer la photo" onClick={onClose}><X /></Button>
      </header>
      <div className="p-4">
        {!preview && <>
          {(camera === "live" || camera === "starting") && <div className="relative overflow-hidden bg-foreground">
            <video ref={videoRef} playsInline muted aria-label="Aperçu de la caméra" className="max-h-[50dvh] w-full object-contain" />
            {camera === "starting" && <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 p-4 text-center"><LoaderCircle className="animate-spin text-accent" /><p role="status" className="mt-2 text-sm font-semibold">Ouverture de la caméra…</p></div>}
            {camera === "live" && <div className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-foreground/70 to-transparent p-3"><Button variant="press" size="lg" onClick={capture} aria-label="Prendre la photo"><Camera />Prendre la photo</Button></div>}
          </div>}
          {camera === "unavailable" && <p role="status" className="mb-3 text-sm text-muted-foreground">La caméra n’a pas pu s’ouvrir ici (autorisation refusée ou appareil sans caméra). Vous pouvez prendre ou choisir une photo ci-dessous.</p>}
          {(camera === "unavailable" || camera === "off") && <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center border-2 border-dashed border-rule bg-background p-6 text-center">
            <Camera size={38} className="mb-3 text-accent" />
            <span className="font-headline text-xl font-bold">Prendre une photo</span>
            <span className="mt-2 max-w-sm text-sm text-muted-foreground">Cadrez la plaque bien à plat, sans reflet. Vous pourrez corriger le nom avant la recherche.</span>
            <input className="sr-only" type="file" accept="image/*" capture="environment" aria-label="Photographier une plaque de rue" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readPhoto(file); }} />
          </label>}
          <div className="mt-3 flex flex-wrap gap-2">
            {camera === "unavailable" && <Button variant="paper" size="sm" onClick={() => void startCamera()}><RotateCcw />Réessayer la caméra</Button>}
            {camera !== "unavailable" && camera !== "off" && <label className="inline-flex cursor-pointer items-center gap-2 border border-rule bg-background px-3 py-1.5 text-sm font-semibold"><ImageUp size={16} />Choisir une photo existante<input className="sr-only" type="file" accept="image/*" aria-label="Choisir une photo existante" onChange={(event) => { const file = event.target.files?.[0]; if (file) { stopCamera(); setCamera("off"); void readPhoto(file); } }} /></label>}
          </div>
        </>}
        {preview && <>
          <div className="relative bg-muted"><img src={preview} alt="Plaque de rue à analyser" className="max-h-64 w-full object-contain" />{reading && <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/75 p-4 text-center"><LoaderCircle className="animate-spin text-accent" /><p role="status" className="mt-2 text-sm font-semibold">Lecture de la plaque… {progress} %</p></div>}</div>
          <Button variant="paper" size="sm" className="mt-2" disabled={reading} onClick={retake}><RotateCcw />Reprendre la photo</Button>
          <label className="mt-3 block text-xs font-semibold" htmlFor="detected-street">Nom détecté ou corrigé</label>
          <input id="detected-street" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Rue d’Arcole" disabled={reading} className="mt-1 w-full border border-input bg-background px-3 py-2 text-sm" />
          {candidates.length > 1 && <div className="mt-2"><p className="text-xs text-muted-foreground">Autres lignes lues :</p><div className="mt-1 flex flex-wrap gap-1">{candidates.filter((candidate) => candidate !== name).map((candidate) => <Button key={candidate} variant="paper" size="sm" className="h-auto whitespace-normal py-1 text-left" onClick={() => setName(candidate)}>{candidate}</Button>)}</div></div>}
        </>}
        {error && <p role="alert" className="mt-3 text-sm text-accent">{error}</p>}
        <p className="mt-3 text-xs text-muted-foreground">La photo est analysée sur cet appareil ; elle n’est pas envoyée ni conservée par le site.</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="paper" onClick={onClose}>Annuler</Button>
          <Button variant="press" disabled={reading || name.trim().length < 3} onClick={() => onResolve(name.trim())}><Search />Trouver l’article</Button>
        </div>
      </div>
    </section>
  </div>;
}

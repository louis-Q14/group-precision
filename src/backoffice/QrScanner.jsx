import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { ImageUp, Loader2 } from 'lucide-react';

/**
 * Lecture d'un QR code avec la caméra (arrière sur téléphone), ou à partir d'une photo
 * quand il n'y a pas de caméra. Appelle onCode(texte) une fois par code lu ; `busy`
 * met la lecture en pause pendant la vérification.
 */

// Lecture d'une image (vidéo ou photo) dessinée dans le canvas
function readCanvas(canvas, source, width, height) {
  if (!width || !height) return null;
  // Réduction des grandes images : la détection reste fiable et beaucoup plus rapide
  const scale = Math.min(1, 1024 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(data, canvas.width, canvas.height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
}

const CAMERA_ERRORS = {
  NotAllowedError: 'Accès à la caméra refusé. Autorisez-le dans le navigateur, ou importez une photo du QR code.',
  NotFoundError: 'Aucune caméra détectée. Importez une photo du QR code.',
  NotReadableError: 'La caméra est utilisée par une autre application.',
};

export default function QrScanner({ onCode, busy }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const lastCode = useRef({ text: '', at: 0 });
  const busyRef = useRef(busy);
  const [cameraState, setCameraState] = useState('starting'); // starting | on | error
  const [cameraError, setCameraError] = useState('');
  const [fileError, setFileError] = useState('');

  busyRef.current = busy;

  // Évite de renvoyer le même code à chaque image tant qu'il reste devant la caméra
  const emit = useCallback((text) => {
    const now = Date.now();
    if (text === lastCode.current.text && now - lastCode.current.at < 4000) return;
    lastCode.current = { text, at: now };
    onCode(text);
  }, [onCode]);

  useEffect(() => {
    let stream;
    let frame;
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      const video = videoRef.current;
      if (!busyRef.current && video && video.readyState >= video.HAVE_ENOUGH_DATA) {
        const text = readCanvas(canvasRef.current, video, video.videoWidth, video.videoHeight);
        if (text) emit(text);
      }
      frame = requestAnimationFrame(tick);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('error');
        setCameraError('Caméra indisponible sur ce navigateur (une connexion HTTPS est nécessaire). Importez une photo du QR code.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (stopped) return;
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();
        setCameraState('on');
        frame = requestAnimationFrame(tick);
      } catch (error) {
        if (stopped) return;
        console.error('Caméra :', error);
        setCameraState('error');
        setCameraError(CAMERA_ERRORS[error?.name] ?? 'Impossible d’ouvrir la caméra. Importez une photo du QR code.');
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [emit]);

  const readFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileError('');
    try {
      const bitmap = await createImageBitmap(file);
      const text = readCanvas(canvasRef.current, bitmap, bitmap.width, bitmap.height);
      bitmap.close?.();
      if (text) {
        lastCode.current = { text: '', at: 0 };
        emit(text);
      } else {
        setFileError('Aucun QR code trouvé sur cette image.');
      }
    } catch {
      setFileError('Image illisible.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
        <video ref={videoRef} muted playsInline className={`h-full w-full object-cover ${cameraState === 'on' ? '' : 'hidden'}`} aria-label="Aperçu de la caméra" />
        {cameraState === 'on' && (
          <div className="pointer-events-none absolute inset-[14%] rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" aria-hidden="true" />
        )}
        {cameraState === 'starting' && (
          <div className="absolute inset-0 grid place-items-center text-sm text-white/55">
            <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Ouverture de la caméra…</span>
          </div>
        )}
        {cameraState === 'error' && (
          <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/60">{cameraError}</p>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/60 text-sm text-white">
            <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Vérification…</span>
          </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <input ref={fileRef} type="file" accept="image/*" onChange={readFile} className="hidden" />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 h-11 rounded-full border border-white/15 hover:bg-white/[0.06] disabled:opacity-60"
      >
        <ImageUp className="h-4 w-4" aria-hidden="true" /> Importer une photo du QR code
      </button>
      {fileError && <p className="text-sm text-red-400" role="alert">{fileError}</p>}
    </div>
  );
}

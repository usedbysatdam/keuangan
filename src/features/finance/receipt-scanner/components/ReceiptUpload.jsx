"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImageUp, Loader2, ShieldCheck, Upload } from "lucide-react";

export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_MIME = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_EXT = /\.(jpe?g|png|webp)$/i;

export function validateClientImageFile(file) {
  if (!file) return { valid: false, message: "Pilih gambar struk terlebih dahulu." };
  const type = String(file.type || "").toLowerCase();
  const extensionOk = ACCEPTED_EXT.test(String(file.name || ""));
  const typeOk = ACCEPTED_MIME.includes(type) || (!type && extensionOk);
  if (!typeOk) {
    return {
      valid: false,
      message: "Format gambar tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.",
    };
  }
  if (file.size === 0) {
    return { valid: false, message: "File gambar kosong. Pilih gambar lain." };
  }
  if (file.size > RECEIPT_MAX_BYTES) {
    return { valid: false, message: "Ukuran gambar melebihi batas 10MB." };
  }
  return { valid: true, message: "" };
}

export default function ReceiptUpload({ onSelect }) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  useEffect(
    () => () => {
      const stream = streamRef.current;
      streamRef.current = null;
      if (stream) stream.getTracks().forEach((track) => track.stop());
    },
    []
  );

  useEffect(() => {
    if (!cameraActive) return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream) {
      video.srcObject = stream;
      video.play().catch(() => {
        // Autoplay can be rejected until the user interacts; preview still shows.
      });
    }
  }, [cameraActive]);

  const acceptFile = (file) => {
    const check = validateClientImageFile(file);
    if (!check.valid) {
      setError(check.message);
      return;
    }
    setError("");
    stopCamera();
    onSelect(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) acceptFile(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget)) setDragActive(false);
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) acceptFile(file);
    event.target.value = "";
  };

  const startCamera = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Kamera langsung tidak tersedia di browser ini. Gunakan tombol Pilih File atau kamera perangkat."
      );
      return;
    }
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      stopCamera();
      setError("Kamera tidak dapat diakses. Beri izin kamera atau gunakan tombol Pilih File.");
    } finally {
      setStarting(false);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError("Kamera belum siap. Tunggu sebentar lalu coba lagi.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Perangkat tidak dapat mengambil foto. Gunakan tombol Pilih File.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Foto gagal diambil. Coba lagi.");
          return;
        }
        const file = new File([blob], `foto-struk-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        acceptFile(file);
      },
      "image/jpeg",
      0.92
    );
  };

  const openFilePicker = () => fileInputRef.current?.click();

  return (
    <div
      className="receipt-upload"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleInputChange}
        tabIndex={-1}
        aria-hidden="true"
      />

      {cameraActive ? (
        <div className="receipt-camera">
          <div className="receipt-camera__stage">
            <video ref={videoRef} muted playsInline aria-label="Pratinjau kamera" />
            <div className="receipt-camera__frame" aria-hidden="true" />
          </div>
          <p className="receipt-camera__hint">Posisikan seluruh struk di dalam bingkai.</p>
          <div className="receipt-camera__actions">
            <button type="button" className="btn btn--ghost" onClick={stopCamera}>
              Batal
            </button>
            <button type="button" className="btn btn--primary" onClick={capturePhoto}>
              <Camera aria-hidden="true" />
              Ambil Foto
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            className={`receipt-dropzone${dragActive ? " is-dragging" : ""}`}
            role="button"
            tabIndex={0}
            onClick={openFilePicker}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openFilePicker();
              }
            }}
            aria-label="Pilih atau tarik gambar struk"
          >
            <span className="receipt-dropzone__icon" aria-hidden="true">
              <ImageUp />
            </span>
            <strong>Tarik & lepas foto struk</strong>
            <span>atau klik untuk memilih file dari perangkat</span>
            <small>JPG, JPEG, PNG, atau WEBP · maks 10MB</small>
          </div>

          <div className="receipt-upload__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={startCamera}
              disabled={starting}
            >
              {starting ? (
                <Loader2 className="receipt-spin" aria-hidden="true" />
              ) : (
                <Camera aria-hidden="true" />
              )}
              {starting ? "Membuka kamera..." : "Buka Kamera"}
            </button>
            <button type="button" className="btn btn--soft" onClick={openFilePicker}>
              <Upload aria-hidden="true" />
              Pilih File
            </button>
          </div>
        </>
      )}

      {error ? (
        <p className="receipt-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <p className="receipt-upload__privacy">
        <ShieldCheck aria-hidden="true" />
        Gambar diproses di server dan disimpan privat di akunmu.
      </p>
    </div>
  );
}

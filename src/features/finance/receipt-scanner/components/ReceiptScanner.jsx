"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, ScanLine, ShieldCheck, X } from "lucide-react";
import Modal from "@/components/shared/Modal";
import { useToast } from "@/components/shared/Toast";
import { useFinance } from "@/features/finance/finance-context";
import { formatRupiah } from "@/lib/utils/currency";
import { getSupabaseAuthBrowserClient } from "@/lib/utils/supabase-auth-browser";
import {
  normalizeReceiptDraft,
  validateReceiptDraft,
} from "../services/receipt-validator";
import {
  buildReceiptPayload,
  receiptDraftToForm,
} from "../utils/receipt-form";
import ReceiptAuthGate from "./ReceiptAuthGate";
import ReceiptUpload from "./ReceiptUpload";
import ReceiptPreview from "./ReceiptPreview";
import ReceiptProcessing, { SCAN_STEPS } from "./ReceiptProcessing";
import ReceiptReview from "./ReceiptReview";
import ReceiptSuccess from "./ReceiptSuccess";

const WIZARD_STEPS = [
  { id: "foto", label: "Foto" },
  { id: "periksa", label: "Periksa" },
  { id: "simpan", label: "Simpan" },
];

const CLIENT_SCAN_TIMEOUT_MS = 65000;

function phaseToWizardIndex(phase) {
  if (phase === "review") return 1;
  if (phase === "success") return 2;
  return 0;
}

function ScannerSession({ onClose, onSaved, onViewTransaction }) {
  const { todayKey } = useFinance();
  const { toast } = useToast();

  const [authState, setAuthState] = useState(() =>
    getSupabaseAuthBrowserClient() ? "checking" : "unconfigured"
  );
  const [authNotice, setAuthNotice] = useState("");
  const [userEmail, setUserEmail] = useState("");

  const [phase, setPhase] = useState("capture");
  const [selected, setSelected] = useState(null);
  const selectedUrlRef = useRef(null);
  const abortRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(null);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [scanError, setScanError] = useState(null);

  const [scanData, setScanData] = useState(null);
  const [form, setForm] = useState(null);
  const [uncertainFields, setUncertainFields] = useState([]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [duplicateConfirm, setDuplicateConfirm] = useState(null);
  const [saved, setSaved] = useState(null);

  // Authentication (Supabase cookie session shared with server route handlers).
  useEffect(() => {
    const supabase = getSupabaseAuthBrowserClient();
    if (!supabase) return undefined;
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data?.session) {
          setAuthState("authenticated");
          setUserEmail(data.session.user?.email || "");
        } else {
          setAuthState("unauthenticated");
        }
      })
      .catch(() => {
        if (active) setAuthState("unauthenticated");
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) {
        setAuthState("authenticated");
        setUserEmail(session.user?.email || "");
        setAuthNotice("");
      } else {
        setAuthState("unauthenticated");
        setUserEmail("");
      }
    });

    return () => {
      active = false;
      subscription?.subscription?.unsubscribe?.();
    };
  }, []);

  // Abort in-flight OCR and release object URLs on close/unmount.
  useEffect(
    () => () => {
      if (abortRef.current) abortRef.current.abort();
      if (selectedUrlRef.current) URL.revokeObjectURL(selectedUrlRef.current);
    },
    []
  );

  const clearSelected = useCallback(() => {
    if (selectedUrlRef.current) URL.revokeObjectURL(selectedUrlRef.current);
    selectedUrlRef.current = null;
    setSelected(null);
  }, []);

  const handleSelect = useCallback((file) => {
    if (selectedUrlRef.current) URL.revokeObjectURL(selectedUrlRef.current);
    const url = URL.createObjectURL(file);
    selectedUrlRef.current = url;
    setSelected({ file, url });
    setScanError(null);
    setPhase("capture");
  }, []);

  const resetSession = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    clearSelected();
    setPhase("capture");
    setCurrentStep(null);
    setCompletedSteps([]);
    setScanError(null);
    setScanData(null);
    setForm(null);
    setUncertainFields([]);
    setSaving(false);
    setSaveError("");
    setDuplicateConfirm(null);
    setSaved(null);
  }, [clearSelected]);

  const startScan = useCallback(async () => {
    if (!selected?.file) return;
    if (authState !== "authenticated") {
      setAuthNotice("Masuk terlebih dahulu untuk memindai struk.");
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_SCAN_TIMEOUT_MS);

    setPhase("processing");
    setScanError(null);
    setCurrentStep("uploading");
    setCompletedSteps([]);
    setScanData(null);
    setDuplicateConfirm(null);
    setSaveError("");

    try {
      const body = new FormData();
      body.append("image", selected.file, selected.file.name || "struk.jpg");

      const response = await fetch("/api/finance/receipts/scan", {
        method: "POST",
        body,
        signal: controller.signal,
        headers: { Accept: "application/x-ndjson" },
      });

      if (response.status === 401) {
        setAuthState("unauthenticated");
        setAuthNotice("Sesi berakhir. Masuk lagi untuk memindai struk.");
        setPhase("capture");
        return;
      }

      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/x-ndjson") || !response.body) {
        const payload = await response.json().catch(() => null);
        const error = new Error(
          payload?.message ||
            (response.status === 504
              ? "Pemrosesan terlalu lama. Coba lagi dengan gambar yang lebih jelas."
              : "Struk gagal diproses. Coba lagi atau gunakan gambar lain.")
        );
        error.code = payload?.error || "SCAN_FAILED";
        throw error;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result = null;
      let streamError = null;

      const processLine = (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let event;
        try {
          event = JSON.parse(trimmed);
        } catch {
          return;
        }
        if (event.type === "progress") {
          const step = event.step;
          setCurrentStep(step);
          const index = SCAN_STEPS.findIndex((item) => item.id === step);
          if (index > 0) {
            const done = SCAN_STEPS.slice(0, index).map((item) => item.id);
            setCompletedSteps((prev) => Array.from(new Set([...prev, ...done])));
          }
        } else if (event.type === "result") {
          result = event.data;
        } else if (event.type === "error") {
          streamError = { code: event.code, message: event.message };
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          processLine(line);
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) processLine(buffer);

      if (streamError) {
        setScanError(streamError);
        return;
      }
      if (!result || !result.draft) {
        setScanError({
          code: "SCAN_INCOMPLETE",
          message: "Hasil pemindaian tidak lengkap. Coba lagi.",
        });
        return;
      }

      setCompletedSteps(SCAN_STEPS.map((item) => item.id));
      setScanData(result);
      setForm(receiptDraftToForm(result.draft));
      setUncertainFields(
        Array.isArray(result.draft.uncertain_fields) ? result.draft.uncertain_fields : []
      );
      setDuplicateConfirm(null);
      setSaveError("");
      setPhase("review");
    } catch (error) {
      if (error?.name === "AbortError") {
        if (timedOut) {
          setScanError({
            code: "SCAN_TIMEOUT",
            message:
              "Pemrosesan terlalu lama. Coba lagi dengan gambar yang lebih jelas atau koneksi yang stabil.",
          });
        }
        return;
      }
      setScanError({
        code: error?.code || "SCAN_FAILED",
        message: error?.message || "Struk gagal diproses. Coba lagi atau gunakan gambar lain.",
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [authState, selected]);

  const payloadForValidation = useMemo(
    () => (form ? buildReceiptPayload(form) : null),
    [form]
  );
  const validation = useMemo(
    () =>
      payloadForValidation
        ? validateReceiptDraft(payloadForValidation, { todayKey })
        : null,
    [payloadForValidation, todayKey]
  );

  const updateForm = useCallback((updater) => {
    setForm((prev) => {
      if (!prev) return prev;
      return typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
    });
    setDuplicateConfirm(null);
    setSaveError("");
  }, []);

  const verifyField = useCallback((field) => {
    setUncertainFields((prev) => prev.filter((item) => item !== field));
  }, []);

  const handleScanAgain = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    clearSelected();
    setPhase("capture");
    setCurrentStep(null);
    setCompletedSteps([]);
    setScanError(null);
    setScanData(null);
    setForm(null);
    setUncertainFields([]);
    setSaving(false);
    setSaveError("");
    setDuplicateConfirm(null);
    setSaved(null);
  }, [clearSelected]);

  const handleSave = useCallback(async () => {
    if (!form || !scanData || saving) return;
    if (!validation?.valid) return;
    if (authState !== "authenticated") {
      setAuthNotice("Sesi berakhir. Masuk lagi untuk menyimpan struk.");
      return;
    }

    const allowDuplicate =
      Array.isArray(duplicateConfirm) && duplicateConfirm.length > 0;
    const receipt = normalizeReceiptDraft(buildReceiptPayload(form));

    const body = new FormData();
    body.append(
      "payload",
      JSON.stringify({
        receipt,
        client_token: scanData.scan_token,
        image_hash: scanData.image?.hash || null,
        ocr_provider: scanData.ocr?.provider || null,
        ocr_confidence: scanData.ocr?.confidence ?? null,
        parser_version: scanData.draft?.parser_version || "1.0",
        allow_duplicate: allowDuplicate,
      })
    );
    if (selected?.file) {
      body.append("image", selected.file, selected.file.name || "struk.jpg");
    }

    setSaving(true);
    setSaveError("");
    try {
      const response = await fetch("/api/finance/receipts/confirm", {
        method: "POST",
        body,
      });
      const payload = await response.json().catch(() => null);

      if (response.status === 401) {
        setAuthState("unauthenticated");
        setAuthNotice("Sesi berakhir. Masuk lagi untuk menyimpan struk.");
        return;
      }

      if (response.status === 409 && payload?.error === "POSSIBLE_DUPLICATE") {
        setDuplicateConfirm(Array.isArray(payload.matches) ? payload.matches : []);
        return;
      }

      if (!response.ok) {
        const firstFieldError = payload?.errors
          ? Object.values(payload.errors)[0]
          : "";
        setSaveError(
          firstFieldError ||
            payload?.message ||
            "Pengeluaran gagal disimpan. Coba lagi."
        );
        return;
      }

      if (!payload?.transaction) {
        setSaveError("Pengeluaran gagal disimpan. Coba lagi.");
        return;
      }

      const result = { ...payload, receipt: payload.receipt || {} };
      setSaved(result);
      setDuplicateConfirm(null);
      setPhase("success");
      onSaved?.(payload.transaction, payload);
      toast({
        title: "Pengeluaran tercatat",
        description: `${payload.transaction.name} · ${formatRupiah(
          Number(payload.transaction.amount) || 0
        )}`,
        tone: "success",
      });
    } catch {
      setSaveError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setSaving(false);
    }
  }, [
    authState,
    duplicateConfirm,
    form,
    onSaved,
    saving,
    scanData,
    selected,
    toast,
    validation,
  ]);

  const wizardIndex = phaseToWizardIndex(phase);
  const showWizard = authState === "authenticated";

  return (
    <div className="modal-body sheet-modal receipt-scanner">
      <div className="sheet-head">
        <button
          type="button"
          className="sheet-circle-btn"
          onClick={onClose}
          aria-label="Tutup pemindai struk"
        >
          <X aria-hidden="true" />
        </button>

        <div className="receipt-scanner__heading">
          <h2 id="receipt-scanner-title" className="sheet-head__title">
            Pindai Struk
          </h2>
          <p>Ubah foto struk menjadi pengeluaran</p>
        </div>

        <span className="receipt-scanner__badge">
          <ScanLine aria-hidden="true" />
          OCR
        </span>
      </div>

      {showWizard ? (
        <div className="receipt-wizard" aria-label="Langkah pemindaian struk">
          <ol className="receipt-wizard__steps">
            {WIZARD_STEPS.map((step, index) => {
              const active = index === wizardIndex;
              const done = index < wizardIndex;
              return (
                <li
                  key={step.id}
                  className={`receipt-wizard__step${active ? " is-active" : ""}${
                    done ? " is-done" : ""
                  }`}
                  aria-current={active ? "step" : undefined}
                >
                  <span className="receipt-wizard__dot" aria-hidden="true">
                    {done ? <Check /> : index + 1}
                  </span>
                  {step.label}
                </li>
              );
            })}
          </ol>
          {userEmail ? (
            <span className="receipt-wizard__user" title={userEmail}>
              <ShieldCheck aria-hidden="true" />
              {userEmail}
            </span>
          ) : null}
        </div>
      ) : null}

      {authState === "checking" ? (
        <div className="receipt-loading" role="status">
          <Loader2 className="receipt-spin" aria-hidden="true" />
          Memeriksa sesi...
        </div>
      ) : null}

      {authState === "unconfigured" ? <ReceiptAuthGate /> : null}

      {authState === "unauthenticated" ? <ReceiptAuthGate notice={authNotice} /> : null}

      {authState === "authenticated" ? (
        <>
          {phase === "capture" && !selected ? <ReceiptUpload onSelect={handleSelect} /> : null}

          {phase === "capture" && selected ? (
            <ReceiptPreview
              selected={selected}
              onScan={startScan}
              onReplace={clearSelected}
            />
          ) : null}

          {phase === "processing" ? (
            <ReceiptProcessing
              imageUrl={selected?.url}
              currentStep={currentStep}
              completedSteps={completedSteps}
              error={scanError}
              onRetry={startScan}
              onReplace={() => {
                if (abortRef.current) abortRef.current.abort();
                clearSelected();
                setScanError(null);
                setCurrentStep(null);
                setCompletedSteps([]);
                setPhase("capture");
              }}
            />
          ) : null}

          {phase === "review" && form && validation ? (
            <ReceiptReview
              form={form}
              onUpdateForm={updateForm}
              validation={validation}
              uncertainFields={uncertainFields}
              onVerifyField={verifyField}
              scanData={scanData}
              saving={saving}
              saveError={saveError}
              duplicateConfirm={duplicateConfirm}
              onSubmit={handleSave}
              onScanAgain={handleScanAgain}
            />
          ) : null}

          {phase === "success" && saved ? (
            <ReceiptSuccess
              saved={saved}
              onViewTransaction={onViewTransaction}
              onScanAnother={resetSession}
              onClose={onClose}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export default function ReceiptScanner({ open, onClose, onSaved, onViewTransaction }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="receipt-scanner-title"
      size="lg"
      className="modal-panel--receipt"
    >
      {open ? (
        <ScannerSession
          onClose={onClose}
          onSaved={onSaved}
          onViewTransaction={onViewTransaction}
        />
      ) : null}
    </Modal>
  );
}

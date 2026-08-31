"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type ScanResponse = {
  success: boolean;
  access?: string;
  action?: "entry" | "exit";
  message: string;
  student?: { name: string; student_number: string; department: string };
  visit?: { entered_at: string; exited_at: string | null };
  duration_seconds?: number;
};

type Phase = "starting" | "ready" | "checking" | "cooldown" | "error";

function clock(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function duration(seconds = 0) {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return secs ? `${mins}m ${secs}s` : `${mins} min`;
}

export default function PublicScanPage() {
  const configuredCooldownValue = Number(process.env.NEXT_PUBLIC_SCAN_COOLDOWN_SECONDS || 4);
  const configuredCooldown = Number.isFinite(configuredCooldownValue) ? Math.max(2, configuredCooldownValue) : 4;
  const [session, setSession] = useState(0);
  const [phase, setPhase] = useState<Phase>("starting");
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [scannerError, setScannerError] = useState("");
  const [countdown, setCountdown] = useState(configuredCooldown);
  const processing = useRef(false);

  useEffect(() => {
    let scanner: any;
    let disposed = false;
    const elementId = `public-qr-reader-${session}`;

    async function start() {
      setPhase("starting");
      try {
        const mod = await import("html5-qrcode");
        if (disposed) return;

        const { Html5Qrcode, Html5QrcodeSupportedFormats } = mod;
        scanner = new Html5Qrcode(elementId, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 12,
            qrbox: { width: 260, height: 260 },
            aspectRatio: 1.333334,
            disableFlip: false,
          },
          async (decodedText: string) => {
            if (processing.current || disposed) return;
            processing.current = true;
            setPhase("checking");

            try {
              await scanner.stop().catch(() => undefined);
              const response = await fetch("/api/access/scan", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  qr: decodedText,
                  device_id: process.env.NEXT_PUBLIC_DOOR_DEVICE_ID || "washroom-1",
                }),
              });
              const data = await response.json().catch(() => ({ message: "Invalid server response." }));
              if (disposed) return;
              setResult({ ...data, success: response.ok && data.success });
            } catch {
              if (disposed) return;
              setResult({ success: false, message: "Could not reach the access server." });
            } finally {
              if (!disposed) {
                setCountdown(configuredCooldown);
                setPhase("cooldown");
              }
            }
          },
          () => undefined,
        );

        if (!disposed) setPhase("ready");
      } catch (error) {
        if (disposed) return;
        setScannerError(error instanceof Error ? error.message : "Camera could not start.");
        setPhase("error");
      }
    }

    start();

    return () => {
      disposed = true;
      if (scanner) scanner.stop().catch(() => undefined);
    };
  }, [session, configuredCooldown]);

  useEffect(() => {
    if (phase !== "cooldown") return;

    if (countdown <= 0) {
      processing.current = false;
      setResult(null);
      setScannerError("");
      setSession((value) => value + 1);
      return;
    }

    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, countdown]);

  function retryCamera() {
    processing.current = false;
    setResult(null);
    setScannerError("");
    setSession((value) => value + 1);
  }

  const statusText =
    phase === "ready"
      ? "READY TO SCAN"
      : phase === "checking"
        ? "CHECKING QR…"
        : phase === "cooldown"
          ? `NEXT SCAN IN ${countdown}s`
          : phase === "error"
            ? "CAMERA ERROR"
            : "STARTING CAMERA…";

  return (
    <main className="public-scan-screen">
      <header className="public-scan-header">
        <div className="public-brand">
          <div className="brand-mark">W</div>
          <div>
            <strong>{process.env.NEXT_PUBLIC_SCHOOL_NAME || "Student Washroom Access"}</strong>
            <span>Public washroom access scanner</span>
          </div>
        </div>
        <Link className="public-admin-link" href="/admin">Admin</Link>
      </header>

      <section className="public-scan-content">
        <div className="public-intro">
          <div className="eyebrow">Public scanner</div>
          <h1>Scan your student QR</h1>
          <p>Hold the QR code on your student card inside the frame. Keep it steady until the system confirms your access.</p>
          <div className={`scan-status ${phase === "ready" ? "ready" : phase === "error" ? "error" : "busy"}`}>
            <i className="dot" /> {statusText}
          </div>
        </div>

        <div className="public-scanner-grid">
          <section className="public-camera-panel">
            <div className="camera-frame">
              <div id={`public-qr-reader-${session}`} className={phase === "cooldown" ? "camera-reader hidden-reader" : "camera-reader"} />
              {phase === "starting" && <div className="camera-overlay-message">Starting camera…</div>}
              {phase === "checking" && <div className="camera-overlay-message">Checking student…</div>}
              {phase === "cooldown" && (
                <div className={result?.success ? "scan-result-overlay success" : "scan-result-overlay denied"}>
                  <div className="scan-result-symbol">{result?.success ? "✓" : "×"}</div>
                  <div className="scan-result-label">{result?.success ? "ACCESS GRANTED" : "ACCESS NOT GRANTED"}</div>
                  <div className="scan-result-student">{result?.student?.name || "QR not accepted"}</div>
                  {result?.student?.student_number && <div className="scan-result-number">{result.student.student_number}</div>}

                  {result?.success ? (
                    <>
                      <div className="scan-result-action">{result.action === "entry" ? "ENTRY RECORDED" : "EXIT RECORDED"}</div>
                      <div className="scan-result-time">
                        {result.action === "entry" ? clock(result.visit?.entered_at) : clock(result.visit?.exited_at)}
                      </div>
                      {result.action === "exit" && (
                        <div className="scan-result-duration">Duration: {duration(result.duration_seconds)}</div>
                      )}
                      <div className="scan-result-message">Door unlock queued.</div>
                    </>
                  ) : (
                    <div className="scan-result-message">{result?.message || "Please contact the administrator."}</div>
                  )}

                  <div className="cooldown-ring">{countdown}</div>
                  <div className="scan-result-next">Scanner will be ready for the next student automatically.</div>
                </div>
              )}
              {phase === "error" && (
                <div className="scan-result-overlay denied">
                  <div className="scan-result-symbol">!</div>
                  <div className="scan-result-label">CAMERA UNAVAILABLE</div>
                  <div className="scan-result-message">{scannerError}</div>
                  <button className="btn secondary large" onClick={retryCamera}>Try camera again</button>
                </div>
              )}
            </div>
            <div className="public-camera-tip">Point the QR code at the square • One student at a time</div>
          </section>

          <aside className="public-help-panel">
            <div className="help-step"><span>1</span><div><strong>Show your QR</strong><p>Place your printed student QR card in front of the camera.</p></div></div>
            <div className="help-step"><span>2</span><div><strong>Wait for confirmation</strong><p>The system verifies your QR and records entry or exit.</p></div></div>
            <div className="help-step"><span>3</span><div><strong>Use the door</strong><p>When access is granted, the ESP8266 receives the temporary unlock command.</p></div></div>
            <div className="public-help-note">Your first scan records entry. Scan the same QR when leaving to record your exit.</div>
          </aside>
        </div>
      </section>
    </main>
  );
}

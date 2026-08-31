"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type ScanResponse = {
  success: boolean;
  access?: string;
  action?: "entry" | "exit";
  message: string;
  student?: {
    name: string;
    student_number: string;
    department: string;
  };
  visit?: {
    entered_at: string;
    exited_at: string | null;
  };
  duration_seconds?: number;
};

type Phase = "starting" | "ready" | "checking" | "cooldown" | "error";

const READER_ID = "public-qr-reader";

function clock(value?: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function duration(seconds = 0) {
  if (seconds < 60) {
    return `${seconds}s`;
  }

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return secs ? `${mins}m ${secs}s` : `${mins} min`;
}

export default function PublicScanPage() {
  const cooldownValue = Number(
    process.env.NEXT_PUBLIC_SCAN_COOLDOWN_SECONDS || 4,
  );

  const configuredCooldown = Number.isFinite(cooldownValue)
    ? Math.max(2, cooldownValue)
    : 4;

  const [phase, setPhase] = useState<Phase>("starting");

  const [result, setResult] = useState<ScanResponse | null>(null);

  const [scannerError, setScannerError] = useState("");

  const [countdown, setCountdown] = useState(configuredCooldown);

  const scannerRef = useRef<any>(null);

  const processingRef = useRef(false);

  const mountedRef = useRef(false);

  const startingRef = useRef(false);

  // -------------------------------------------
  // Process QR
  // -------------------------------------------

  const processQr = useCallback(
    async (decodedText: string) => {
      if (processingRef.current) {
        return;
      }

      processingRef.current = true;

      setPhase("checking");

      // IMPORTANT:
      // Pause camera instead of stopping/destroying it
      try {
        scannerRef.current?.pause(true);
      } catch {
        // Ignore pause failure
      }

      try {
        const response = await fetch("/api/access/scan", {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          cache: "no-store",

          body: JSON.stringify({
            qr: decodedText,

            device_id: process.env.NEXT_PUBLIC_DOOR_DEVICE_ID || "washroom-1",
          }),
        });

        let data: any;

        try {
          data = await response.json();
        } catch {
          data = {
            success: false,
            message: "The server returned an invalid response.",
          };
        }

        if (!mountedRef.current) {
          return;
        }

        setResult({
          ...data,

          success: response.ok && data.success === true,
        });
      } catch (error) {
        console.error("Access scan failed:", error);

        if (!mountedRef.current) {
          return;
        }

        setResult({
          success: false,
          message: "Could not reach the access server.",
        });
      }

      if (!mountedRef.current) {
        return;
      }

      setCountdown(configuredCooldown);

      setPhase("cooldown");
    },
    [configuredCooldown],
  );

  // -------------------------------------------
  // Start scanner ONCE
  // -------------------------------------------

  const startScanner = useCallback(async () => {
    if (startingRef.current || scannerRef.current) {
      return;
    }

    startingRef.current = true;

    setScannerError("");
    setPhase("starting");

    try {
      const mod = await import("html5-qrcode");

      if (!mountedRef.current) {
        return;
      }

      const { Html5Qrcode, Html5QrcodeSupportedFormats } = mod;

      const scanner = new Html5Qrcode(READER_ID, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],

        verbose: false,
      });

      scannerRef.current = scanner;

      await scanner.start(
        {
          facingMode: "environment",
        },

        {
          fps: 10,

          qrbox: {
            width: 260,
            height: 260,
          },

          aspectRatio: 1.333334,

          disableFlip: false,
        },

        (decodedText: string) => {
          processQr(decodedText);
        },

        () => {
          // QR not detected yet.
          // Don't do anything.
        },
      );

      if (mountedRef.current) {
        setPhase("ready");
      }
    } catch (error) {
      console.error("Camera start error:", error);

      scannerRef.current = null;

      if (mountedRef.current) {
        setScannerError(
          error instanceof Error ? error.message : "Camera could not start.",
        );

        setPhase("error");
      }
    } finally {
      startingRef.current = false;
    }
  }, [processQr]);

  // -------------------------------------------
  // Initial camera start
  // -------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    startScanner();

    return () => {
      mountedRef.current = false;

      processingRef.current = true;

      const scanner = scannerRef.current;

      scannerRef.current = null;

      if (scanner) {
        try {
          scanner
            .stop()
            .catch(() => undefined)
            .finally(() => {
              try {
                scanner.clear();
              } catch {
                // Ignore
              }
            });
        } catch {
          // Ignore
        }
      }
    };
  }, [startScanner]);

  // -------------------------------------------
  // Cooldown
  // -------------------------------------------

  useEffect(() => {
    if (phase !== "cooldown") {
      return;
    }

    if (countdown <= 0) {
      setResult(null);
      setScannerError("");

      processingRef.current = false;

      try {
        scannerRef.current?.resume();

        setPhase("ready");
      } catch (error) {
        console.error("Camera resume failed:", error);

        setScannerError("Camera could not resume.");

        setPhase("error");
      }

      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((value) => Math.max(0, value - 1));
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [phase, countdown]);

  // -------------------------------------------
  // Retry
  // -------------------------------------------

  async function retryCamera() {
    processingRef.current = false;

    setResult(null);

    setScannerError("");

    const oldScanner = scannerRef.current;

    scannerRef.current = null;

    if (oldScanner) {
      try {
        await oldScanner.stop().catch(() => undefined);

        oldScanner.clear();
      } catch {
        // Ignore cleanup errors
      }
    }

    await startScanner();
  }

  // -------------------------------------------
  // Status
  // -------------------------------------------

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
            <strong>
              {process.env.NEXT_PUBLIC_SCHOOL_NAME || "Student Washroom Access"}
            </strong>

            <span>Public washroom access scanner</span>
          </div>
        </div>

        <Link className="public-admin-link" href="/admin">
          Admin
        </Link>
      </header>

      <section className="public-scan-content">
        <div className="public-intro">
          <div className="eyebrow">Public scanner</div>

          <h1>Scan your student QR</h1>

          <p>
            Hold the QR code on your student card inside the frame. Keep it
            steady until the system confirms your access.
          </p>

          <div
            className={`scan-status ${
              phase === "ready" ? "ready" : phase === "error" ? "error" : "busy"
            }`}
          >
            <i className="dot" />

            {statusText}
          </div>
        </div>

        <div className="public-scanner-grid">
          <section className="public-camera-panel">
            <div className="camera-frame">
              {/* IMPORTANT:
                  Stable element.
                  Never changes ID.
              */}

              <div id={READER_ID} className="camera-reader" />

              {phase === "starting" && (
                <div className="camera-overlay-message">Starting camera…</div>
              )}

              {phase === "checking" && (
                <div className="camera-overlay-message">Checking student…</div>
              )}

              {phase === "cooldown" && (
                <div
                  className={
                    result?.success
                      ? "scan-result-overlay success"
                      : "scan-result-overlay denied"
                  }
                >
                  <div className="scan-result-symbol">
                    {result?.success ? "✓" : "×"}
                  </div>

                  <div className="scan-result-label">
                    {result?.success ? "ACCESS GRANTED" : "ACCESS NOT GRANTED"}
                  </div>

                  <div className="scan-result-student">
                    {result?.student?.name || "QR not accepted"}
                  </div>

                  {result?.student?.student_number && (
                    <div className="scan-result-number">
                      {result.student.student_number}
                    </div>
                  )}

                  {result?.success ? (
                    <>
                      <div className="scan-result-action">
                        {result.action === "entry"
                          ? "ENTRY RECORDED"
                          : "EXIT RECORDED"}
                      </div>

                      <div className="scan-result-time">
                        {result.action === "entry"
                          ? clock(result.visit?.entered_at)
                          : clock(result.visit?.exited_at)}
                      </div>

                      {result.action === "exit" && (
                        <div className="scan-result-duration">
                          Duration: {duration(result.duration_seconds)}
                        </div>
                      )}

                      <div className="scan-result-message">
                        Door unlock queued.
                      </div>
                    </>
                  ) : (
                    <div className="scan-result-message">
                      {result?.message || "Please contact the administrator."}
                    </div>
                  )}

                  <div className="cooldown-ring">{countdown}</div>

                  <div className="scan-result-next">
                    Ready for the next student automatically.
                  </div>
                </div>
              )}

              {phase === "error" && (
                <div className="scan-result-overlay denied">
                  <div className="scan-result-symbol">!</div>

                  <div className="scan-result-label">CAMERA UNAVAILABLE</div>

                  <div className="scan-result-message">{scannerError}</div>

                  <button
                    type="button"
                    className="btn secondary large"
                    onClick={retryCamera}
                  >
                    Try camera again
                  </button>
                </div>
              )}
            </div>

            <div className="public-camera-tip">
              Point the QR code at the square • One student at a time
            </div>
          </section>

          <aside className="public-help-panel">
            <div className="help-step">
              <span>1</span>

              <div>
                <strong>Show your QR</strong>

                <p>
                  Place your printed student QR card in front of the camera.
                </p>
              </div>
            </div>

            <div className="help-step">
              <span>2</span>

              <div>
                <strong>Wait for confirmation</strong>

                <p>The system verifies your QR and records entry or exit.</p>
              </div>
            </div>

            <div className="help-step">
              <span>3</span>

              <div>
                <strong>Use the door</strong>

                <p>
                  When access is granted, the ESP8266 receives the temporary
                  unlock command.
                </p>
              </div>
            </div>

            <div className="public-help-note">
              Your first scan records entry. Scan the same QR when leaving to
              record your exit.
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

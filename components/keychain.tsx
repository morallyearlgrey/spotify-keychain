"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  Check,
  Copy,
  KeyRound,
  Wifi,
  Cpu,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { useApp, post } from "./app-provider";
export function Keychain() {
  const { state, reload } = useApp();
  const [credential, setCredential] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false),
    [reset, setReset] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const online =
    now > 0 &&
    !!state.device?.last_seen &&
    now - new Date(state.device.last_seen).getTime() < 20000;
  async function generate() {
    setBusy(true);
    try {
      const d = await post("/api/device/register");
      setCredential(d.credential);
      setReset(false);
      setMessage("Save this device key now. It is only shown once.");
      await reload();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(credential);
      setCopied(true);
    } catch {
      setMessage("Select and copy the key below.");
    }
  }
  return (
    <section className="content-page">
      <div className="page-heading">
        <h1>A small connection.</h1>
        <p>Your music, one little screen away.</p>
      </div>
      <div className="setup-layout">
        <div className="glass setup-panel">
          <div className="device-status">
            <span className={"status-dot " + (online ? "online" : "")} />
            <strong>
              {online
                ? "Keychain online"
                : state.device
                  ? "Waiting for your keychain"
                  : "Let’s meet your keychain"}
            </strong>
            <button
              className="text-button"
              onClick={reload}
              aria-label="Refresh device status"
            >
              <RefreshCw size={16} />
            </button>
          </div>
          <p className="muted">
            {state.device?.last_seen
              ? "Last seen " + new Date(state.device.last_seen).toLocaleString()
              : "Connect your XIAO ESP32-S3 to get started."}
          </p>
          <div className="version-row">
            <span>Display settings</span>
            <strong>
              {state.device?.applied_version === state.settings.version
                ? "Applied"
                : state.settings.version
                  ? "Waiting to sync"
                  : "Not configured"}
            </strong>
          </div>
          <p className="fine-print">
            A setting is marked applied only after the keychain confirms it has
            drawn the display.
          </p>
        </div>
        <div className="setup-steps">
          <section className="glass step-panel">
            <span className="step-number">01</span>
            <div>
              <h2>
                <Cpu size={21} />
                Upload the firmware
              </h2>
              <p>
                In Arduino IDE choose <strong>XIAO_ESP32S3</strong>. Open the
                sketch, install the libraries listed in the setup guide, then
                upload over USB.
              </p>
              <a className="button subtle" href="/api/firmware" download>
                <ArrowDownToLine size={18} />
                Download Arduino sketch
              </a>
            </div>
          </section>
          <section className="glass step-panel">
            <span className="step-number">02</span>
            <div>
              <h2>
                <KeyRound size={21} />
                Link your account
              </h2>
              <p>
                Create a private key for your single keychain. You’ll enter it
                on the keychain’s local setup page.
              </p>
              {!state.profile ? (
                <Link className="button primary" href="/login">
                  Connect Spotify
                  <ArrowRight size={17} />
                </Link>
              ) : (
                <button
                  className="button subtle"
                  onClick={() => (state.device ? setReset(true) : generate())}
                  disabled={busy}
                >
                  {busy
                    ? "Creating…"
                    : state.device
                      ? "Replace device key"
                      : "Create device key"}
                </button>
              )}
              {reset && (
                <div className="inline-confirm">
                  <p>
                    Replacing the key disconnects the current firmware until you
                    enter the new key.
                  </p>
                  <button className="text-button" onClick={generate}>
                    Replace key
                  </button>
                  <button
                    className="text-button"
                    onClick={() => setReset(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
              {credential && (
                <div className="credential">
                  <code>{credential}</code>
                  <button
                    onClick={copy}
                    className="round-button"
                    aria-label="Copy device key"
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                  </button>
                </div>
              )}
              <p className="form-message" role="status">
                {message}
              </p>
            </div>
          </section>
          <section className="glass step-panel">
            <span className="step-number">03</span>
            <div>
              <h2>
                <Wifi size={21} />
                Join your hotspot
              </h2>
              <p>
                The LCD shows a <strong>Keychain-Setup</strong> network and its
                password. Join it, then open <strong>http://192.168.4.1</strong>
                .
              </p>
              <p>
                Enter your hotspot name, password, device key, and this
                website’s <strong>public HTTPS address</strong>. Save, switch
                back, and enable your phone hotspot.
              </p>
              <p className="field-help">
                On iPhone, enable Allow Others to Join. Use Maximize
                Compatibility for 2.4 GHz. A long press on the screen button
                reopens setup; your hotspot password stays on the ESP32.
              </p>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

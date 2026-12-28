"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  Check,
  Copy,
  KeyRound,
  ListMusic,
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
      setCopied(false);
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
    <section className="content-page keychain-page" aria-labelledby="keychain-title">
      <header className="page-heading">
        <h1 className="page-title" id="keychain-title">Keychain</h1>
        <p>Set up your keychain and check its connection.</p>
      </header>
      <section className="keychain-sleeve" aria-label="Device status">
        <div className="device-status">
          <span className={"status-dot " + (online ? "online" : "")} aria-hidden="true" />
          <strong>
            {online
              ? "Keychain online"
              : state.device
                ? "Waiting for your keychain"
                : "Keychain not linked"}
          </strong>
          <button
            className="text-button"
            onClick={reload}
            aria-label="Refresh device status"
          >
            <RefreshCw size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="keychain-sleeve__facts">
          <span>
            Display settings <strong>
              {state.device?.applied_version === state.settings.version
                ? "applied"
                : state.settings.version ? "waiting to sync" : "not configured"}
            </strong>
          </span>
          {state.device?.last_seen && (
            <span>Last seen {new Date(state.device.last_seen).toLocaleString()}</span>
          )}
        </div>
      </section>
      <section className="keychain-tracklist" aria-labelledby="keychain-tracklist-title">
        <header className="keychain-tracklist__heading">
          <span><ListMusic size={17} aria-hidden="true" /></span>
          <h2 id="keychain-tracklist-title">Setup tracklist</h2>
        </header>
        <ol role="list">
          <li className="keychain-track">
            <span className="keychain-track__number" aria-hidden="true">01</span>
            <div className="keychain-track__content">
              <h3>Upload the firmware <Cpu size={21} aria-hidden="true" /></h3>
              <p>
                In Arduino IDE choose <strong>XIAO_ESP32S3</strong>. Open the
                sketch, install the libraries listed in the setup guide, then
                upload over USB.
              </p>
              <a className="button subtle" href="/api/firmware" download>
                <ArrowDownToLine size={18} aria-hidden="true" />
                Download Arduino sketch
              </a>
            </div>
          </li>
          <li className="keychain-track">
            <span className="keychain-track__number" aria-hidden="true">02</span>
            <div className="keychain-track__content">
              <h3>Link your account <KeyRound size={21} aria-hidden="true" /></h3>
              <p>
                Create a private device key to enter on the keychain’s setup page.
              </p>
              {!state.profile ? (
                <Link className="button primary" href="/login">
                  Connect Spotify
                  <ArrowRight size={17} aria-hidden="true" />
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
                  <p>Enter the replacement key on your keychain to reconnect it.</p>
                  <button className="text-button" onClick={generate} disabled={busy}>
                    Replace key
                  </button>
                  <button
                    className="text-button"
                    onClick={() => setReset(false)}
                    disabled={busy}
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
                    aria-label={copied ? "Device key copied" : "Copy device key"}
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                  </button>
                </div>
              )}
              <p className="form-message" role="status">{message}</p>
            </div>
          </li>
          <li className="keychain-track">
            <span className="keychain-track__number" aria-hidden="true">03</span>
            <div className="keychain-track__content">
              <h3>Join your hotspot <Wifi size={21} aria-hidden="true" /></h3>
              <p>
                Join the <strong>Keychain-Setup</strong> network with the password
                shown on the LCD, then open <strong>http://192.168.4.1</strong>.
              </p>
              <p>
                Enter your hotspot name, password, device key, and this website’s
                public HTTPS address. Save your settings, then turn your phone
                hotspot back on.
              </p>
              <p>
                On iPhone, turn on Allow Others to Join and Maximize Compatibility.
                Hold the screen button to reopen setup.
              </p>
            </div>
          </li>
        </ol>
      </section>
    </section>
  );
}

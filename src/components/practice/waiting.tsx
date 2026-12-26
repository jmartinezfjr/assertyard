"use client";

import { useEffect, useState } from "react";
import { Exercise } from "./exercise";

type Load = "idle" | "loading" | "ready" | "failed";

function SlowReport() {
  const [state, setState] = useState<Load>("idle");
  async function load() {
    setState("loading");
    const response = await fetch("/api/v1/practice/delay?ms=2000").catch(() => null);
    setState(response?.ok ? "ready" : "failed");
  }
  return (
    <div aria-busy={state === "loading"}>
      <button type="button" disabled={state === "loading"} onClick={load}>
        Load report
      </button>
      <p role="status">{{ idle: "", loading: "Loading…", ready: "Report ready: 128 tests passed", failed: "The report did not load" }[state]}</p>
    </div>
  );
}

function Flaky() {
  const [attempts, setAttempts] = useState(0);
  const [state, setState] = useState<Load>("idle");
  async function send() {
    setState("loading");
    const next = attempts + 1;
    // Fails twice and works on the third try, every time.
    const response = await fetch(`/api/v1/practice/status/${next % 3 ? 503 : 200}`).catch(() => null);
    setAttempts(next);
    setState(response?.ok ? "ready" : "failed");
  }
  return (
    <>
      <button type="button" disabled={state === "loading"} onClick={send}>
        {state === "failed" ? "Try again" : "Send results"}
      </button>
      <p role="status">{state === "ready" ? `Sent after ${attempts} attempts` : state === "failed" ? "The service is unavailable" : ""}</p>
    </>
  );
}

function Progress() {
  const [percent, setPercent] = useState<number | null>(null);
  const running = percent !== null && percent < 100;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setPercent((value) => Math.min(100, (value ?? 0) + 10)), 250);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <>
      <button type="button" disabled={running} onClick={() => setPercent(0)}>
        Run the suite
      </button>
      {percent !== null && <progress aria-label="Suite progress" value={percent} max={100} />}
      <p role="status">{percent === 100 && "Suite finished"}</p>
    </>
  );
}

function ComeAndGo() {
  const [step, setStep] = useState<"start" | "leaving" | "gone">("start");
  useEffect(() => {
    if (step !== "leaving") return;
    const timer = setTimeout(() => setStep("gone"), 1500);
    return () => clearTimeout(timer);
  }, [step]);
  return (
    <>
      <button type="button" disabled={step === "leaving"} onClick={() => setStep(step === "gone" ? "start" : "leaving")}>
        {step === "gone" ? "Show banner" : "Hide banner"}
      </button>
      {step !== "gone" && <p data-testid="banner">Maintenance tonight</p>}
    </>
  );
}

export function Waiting() {
  return (
    <>
      <Exercise title="Slow answer" task="Wait for the report itself. The time can change, so a fixed wait is a trap.">
        <SlowReport />
      </Exercise>
      <Exercise title="Service that fails" task="It fails twice and then works. Check the error, then keep trying until the results are sent.">
        <Flaky />
      </Exercise>
      <Exercise title="Progress" task="Run the suite and wait until the progress reaches 100%.">
        <Progress />
      </Exercise>
      <Exercise title="Element that leaves" task="Hide the banner and check that it is really gone from the page.">
        <ComeAndGo />
      </Exercise>
    </>
  );
}

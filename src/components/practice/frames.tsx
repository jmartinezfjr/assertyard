"use client";

import { Exercise } from "./exercise";

function attachPanel(host: HTMLDivElement | null) {
  if (!host || host.shadowRoot) return;
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>button,input{font:inherit;min-height:44px;padding:8px 12px;margin:4px 8px 4px 0}</style>
    <label>Build number <input type="text" inputmode="numeric"></label>
    <button type="button">Check build</button>
    <p role="status"></p>`;
  const input = root.querySelector("input")!;
  const status = root.querySelector("p")!;
  root.querySelector("button")!.addEventListener("click", () => {
    status.textContent = /^\d+$/.test(input.value) ? `Build ${input.value} is green` : "Enter a number";
  });
}

export function Frames() {
  return (
    <>
      <Exercise title="Three layers" task="Send a code from layer three and check that layer one received it.">
        <iframe src="/frames/layer-1.html" title="Layer one" />
      </Exercise>
      <Exercise title="Slow frame" task="The frame appears at once, but its button takes a while. Subscribe without a fixed wait.">
        <iframe src="/frames/slow.html" title="Newsletter" className="short" />
      </Exercise>
      <Exercise title="Frame that reloads" task="Press Continue. The frame then loads a new page, so find “Pay now” again and finish the payment.">
        <iframe src="/frames/steps.html" title="Payment" className="short" />
      </Exercise>
      <Exercise title="Two frames that look the same" task="Save “10 King St” only in the shipping address, and check that billing did not change.">
        <div className="twins">
          <iframe src="/frames/address.html" title="Billing address" />
          <iframe src="/frames/address.html" title="Shipping address" />
        </div>
      </Exercise>
      <Exercise title="Shadow DOM inside a frame" task="Two barriers at once. Give five stars and check the answer.">
        <iframe src="/frames/shadow.html" title="Rating" className="short" />
      </Exercise>
      <Exercise title="Shadow DOM" task="Check build 42. Playwright sees inside the component, but some other tools need extra steps.">
        <div ref={attachPanel} data-testid="shadow-host" />
      </Exercise>
    </>
  );
}

import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it } from "vitest";

const appHtml = readFileSync(new URL("../../docs/index.html", import.meta.url), "utf8");
let app: JSDOM | undefined;

function currentApp() {
  if (!app) throw new Error("The RICE app has not been started.");
  return app;
}

function element<T extends HTMLElement>(selector: string): T {
  const found = currentApp().window.document.querySelector<T>(selector);
  if (!found) throw new Error(`Could not find ${selector}.`);
  return found;
}

function setValue(selector: string, value: string) {
  const field = element<HTMLInputElement | HTMLSelectElement>(selector);
  field.value = value;
  const eventType = field.tagName === "SELECT" ? "change" : "input";
  field.dispatchEvent(new currentApp().window.Event(eventType, { bubbles: true }));
}

function addFeature() {
  element<HTMLFormElement>("#rice-form").dispatchEvent(
    new currentApp().window.Event("submit", { bubbles: true, cancelable: true }),
  );
}

function fillFeature(name: string, reach: string, impact: string, confidence: string, effort: string) {
  setValue("#feature-name", name);
  setValue("#reach", reach);
  setValue("#impact", impact);
  setValue("#confidence", confidence);
  setValue("#effort", effort);
}

afterEach(() => {
  app?.window.close();
  app = undefined;
});

describe("RICE Prioritization Tool", () => {
  it("calculates the requested scores and ranks features with proportional bars", () => {
    app = new JSDOM(appHtml, { runScripts: "dangerously", url: "https://rice-tool.test/" });

    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("—");
    expect(element<HTMLInputElement>("#feature-name").value).toBe("");

    fillFeature("Onboarding", "1000", "3", "80", "2");
    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("1200.00");
    addFeature();
    fillFeature("AI Assistant", "800", "2", "80", "4");
    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("320.00");
    addFeature();
    fillFeature("Dark Mode", "600", "1", "80", "2");
    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("240.00");
    addFeature();

    const rows = Array.from(element<HTMLTableSectionElement>("#feature-rows").querySelectorAll("tr"));
    expect(rows.map((row) => row.cells.item(0)?.textContent)).toEqual([
      "Onboarding",
      "AI Assistant",
      "Dark Mode",
    ]);
    expect(rows[0]?.cells.item(5)?.textContent).toBe("1200.00");

    const bars = Array.from(element<HTMLOListElement>("#priority-chart").querySelectorAll(".bar-fill"));
    expect(Number.parseFloat(bars[0]?.getAttribute("style")?.replace("width:", "") ?? "0")).toBe(100);
    expect(Number.parseFloat(bars[1]?.getAttribute("style")?.replace("width:", "") ?? "0")).toBeCloseTo(26.67, 1);
    expect(Number.parseFloat(bars[2]?.getAttribute("style")?.replace("width:", "") ?? "0")).toBe(20);
  });

  it("rejects fractional reach and effort values and prevents division by zero", () => {
    app = new JSDOM(appHtml, { runScripts: "dangerously", url: "https://rice-tool.test/" });
    fillFeature("Fractional estimates", "1.5", "3", "80", "2");

    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("—");
    expect(element<HTMLButtonElement>("#add-feature").disabled).toBe(true);
    element<HTMLInputElement>("#reach").dispatchEvent(new currentApp().window.Event("blur"));
    expect(element<HTMLParagraphElement>("#reach-error").textContent).toBe("Enter a non-negative whole number.");

    setValue("#reach", "1000");
    setValue("#effort", "1.5");
    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("—");
    expect(element<HTMLButtonElement>("#add-feature").disabled).toBe(true);
    element<HTMLInputElement>("#effort").dispatchEvent(new currentApp().window.Event("blur"));
    expect(element<HTMLParagraphElement>("#effort-error").textContent).toBe("Use 0.5 or a positive whole number.");

    setValue("#effort", "0");
    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("—");
    expect(element<HTMLButtonElement>("#add-feature").disabled).toBe(true);
  });

  it("accepts zero reach and half a person-month, then reset preserves the backlog", () => {
    app = new JSDOM(appHtml, { runScripts: "dangerously", url: "https://rice-tool.test/" });
    fillFeature("No reach yet", "0", "3", "100", "0.5");

    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("0.00");
    expect(element<HTMLButtonElement>("#add-feature").disabled).toBe(false);
    addFeature();
    expect(element<HTMLElement>("#feature-rows").querySelectorAll("tr")).toHaveLength(1);
    expect(element<HTMLElement>("#priority-chart").querySelector(".bar-fill")?.getAttribute("style")).toContain("0%");

    fillFeature("Next feature", "40", "1", "50", "2");
    element<HTMLButtonElement>("#reset-form").click();

    expect(element<HTMLInputElement>("#feature-name").value).toBe("");
    expect(element<HTMLOutputElement>("#score-result").textContent).toBe("—");
    expect(element<HTMLElement>("#feature-rows").querySelectorAll("tr")).toHaveLength(1);
    expect(element<HTMLParagraphElement>("#feature-name-error").textContent).toBe("");
  });
});
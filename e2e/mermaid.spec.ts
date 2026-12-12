import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const sequencePath = "/blog/20250720-whisper-typing";

test.describe("diagrams without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("mermaid fences are static, accessible diagrams", async ({ page }) => {
    await page.goto(sequencePath);
    const body = page.locator("[data-article-body]");
    const sequence = body.getByRole("document");

    await expect(sequence).toHaveCount(1);
    await expect(sequence).toBeVisible();
    await expect(sequence).toHaveAccessibleName("ダイアグラム");
    await expect(sequence.getByText("SIGUSR1").first()).toBeVisible();
    await expect(body.locator("code.language-mermaid")).toHaveCount(0);

    const sequenceBox = await sequence.boundingBox();
    expect(sequenceBox?.width).toBeLessThanOrEqual(
      page.viewportSize()?.width ?? 0,
    );
  });
});

const themeModes = ["light", "dim", "dark"];

test("diagram figures follow the site theme", async ({ page }) => {
  await page.goto(sequencePath);
  const figureBackgrounds: string[] = [];
  const labelFills: string[] = [];
  const edgeStrokes: string[] = [];

  for (const theme of themeModes) {
    await page.evaluate((value) => {
      globalThis.localStorage.setItem("theme-preference", value);
    }, theme);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

    const diagram = await page.evaluate(() => {
      const figure = globalThis.document.querySelector(
        "[data-mermaid-diagram]",
      );
      const label = figure?.querySelector('.pele-node[data-id="U"] text');
      const edge = figure?.querySelector(".pele-edges path");
      if (!figure || !label || !edge) {
        return null;
      }
      return {
        body: globalThis.getComputedStyle(globalThis.document.body)
          .backgroundColor,
        figure: globalThis.getComputedStyle(figure).backgroundColor,
        label: globalThis.getComputedStyle(label).fill,
        edge: globalThis.getComputedStyle(edge).stroke,
      };
    });
    if (!diagram) {
      throw new Error("diagram figure has no node text to measure");
    }

    expect(diagram.figure).toBe(diagram.body);
    figureBackgrounds.push(diagram.figure);
    labelFills.push(diagram.label);
    edgeStrokes.push(diagram.edge);
  }

  expect(new Set(figureBackgrounds).size).toBe(themeModes.length);
  expect(new Set(labelFills).size).toBe(themeModes.length);
  expect(new Set(edgeStrokes).size).toBe(themeModes.length);
});

test("diagram figures pass a scoped accessibility audit", async ({ page }) => {
  await page.goto(sequencePath);
  const analysis = await new AxeBuilder({ page })
    .include("[data-mermaid-diagram]")
    .analyze();
  expect(analysis.violations).toEqual([]);
});

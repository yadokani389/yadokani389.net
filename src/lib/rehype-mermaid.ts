import type { Element, Root } from "hast";
import { fromHtml } from "hast-util-from-html";
import { h } from "hastscript";
import { PeleError, render } from "pele";
import { SKIP, visit } from "unist-util-visit";

const mermaidLanguageClass = "language-mermaid";
const fallbackTitle = "ダイアグラム";

const mermaidSource = (node: Element): string | null => {
  if (node.tagName !== "pre" || node.children.length !== 1) {
    return null;
  }
  const [code] = node.children;
  if (
    code.type !== "element" ||
    code.tagName !== "code" ||
    !code.properties.className?.includes(mermaidLanguageClass)
  ) {
    return null;
  }
  return code.children
    .map((child) => (child.type === "text" ? child.value : ""))
    .join("");
};

const svgElement = (svg: string): Element | null => {
  const [node] = fromHtml(svg, { fragment: true }).children;
  return node?.type === "element" && node.tagName === "svg" ? node : null;
};

const figureOf = (svg: Element, idPrefix: string): Element => {
  if (!svg.properties.ariaLabelledBy) {
    const titleId = `${idPrefix}-title`;
    svg.children.unshift(h("title", { id: titleId }, fallbackTitle));
    svg.properties.ariaLabelledBy = [titleId];
  }
  return h("figure", { dataMermaidDiagram: true }, [svg]);
};

const rehypeMermaid = () => {
  return (tree: Root) => {
    let index = 0;
    visit(tree, "element", (node, position, parent) => {
      if (!parent || position === undefined) {
        return;
      }
      const source = mermaidSource(node);
      if (source === null) {
        return;
      }
      const idPrefix = `mermaid-${index++}`;
      let svg: Element | null;
      try {
        svg = svgElement(
          render(source, { idPrefix, links: false, images: false }).svg,
        );
      } catch (error) {
        if (error instanceof PeleError) {
          return;
        }
        throw error;
      }
      if (!svg) {
        return;
      }
      parent.children[position] = figureOf(svg, idPrefix);
      return [SKIP];
    });
  };
};

export default rehypeMermaid;

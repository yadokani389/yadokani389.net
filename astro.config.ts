import mdx from "@astrojs/mdx";
import icon from "astro-icon";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import process from "node:process";
import { SITE_URL } from "./src/consts";
import { isTagArchive } from "./src/seo/indexing";
import rehypeBudoux from "./src/lib/rehype-budoux";
import rehypeMermaid from "./src/lib/rehype-mermaid";
import remarkCodeFilename from "./src/lib/remark-code-filename";
import shikiCodeFilenameTransformer from "./src/lib/shiki-code-filename-transformer";
import rehypeTypst from "@myriaddreamin/rehype-typst";
import remarkLinkCard from "remark-link-card-plus";
import remarkRuby from "remark-denden-ruby";
import remarkGemoji from "remark-gemoji";
import remarkMath from "remark-math";

// https://astro.build/config
export default defineConfig({
  site: process.env.SITE_URL || SITE_URL,
  integrations: [
    sitemap({
      filter: (page) => !isTagArchive(new globalThis.URL(page).pathname),
    }),
    svelte(),
    mdx(),
    icon(),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        external: ["/pagefind/pagefind.js"],
      },
    },
  },
  markdown: {
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["mermaid"],
    },
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      transformers: [shikiCodeFilenameTransformer()],
    },
    processor: unified({
      remarkPlugins: [
        remarkCodeFilename,
        remarkMath,
        remarkRuby,
        remarkGemoji,
        [
          remarkLinkCard,
          {
            cache: true,
            noFavicon: false,
            noThumbnail: false,
            shortenUrl: true,
          },
        ],
      ],
      rehypePlugins: [rehypeBudoux, rehypeTypst, rehypeMermaid],
    }),
  },
});

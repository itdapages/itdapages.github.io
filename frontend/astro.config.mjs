import { defineConfig } from "astro/config";

// 정적 사이트로 빌드해요(dist/). Cloudflare Pages가 그대로 올려 줘요.
export default defineConfig({
  site: "https://itda.pages.dev",
  trailingSlash: "ignore",
  build: { format: "directory" },
});

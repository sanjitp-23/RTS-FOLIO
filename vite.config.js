import { globSync } from 'node:fs';
import { defineConfig } from 'vite';

// Each .html file is a shell. This fills it from src/content.js, so the text is
// real HTML: readable without JavaScript and by search engines.
function pages() {
  return {
    name: 'pages',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const { head, body } = ctx.server
          ? await ctx.server.ssrLoadModule('/src/render.js')
          : await import('./src/render.js');
        return html
          .replace(/<!--head:([\w/-]+)-->/, (_, page) => head(page))
          .replace(/<!--body:([\w/-]+)-->/, (_, page) => body(page));
      },
    },
    handleHotUpdate({ file, server }) {
      if (/src\/(content\.js|render\.js|ticket\.js|art\/.*)$/.test(file)) server.ws.send({ type: 'full-reload' });
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  base: './', // works in any folder, including GitHub Pages
  plugins: [pages()],
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: ['index.html', 'works/index.html', 'experience/index.html', 'about/index.html', 'skills/index.html', 'contact/index.html', ...globSync('work/*/index.html')],
    },
  },
});

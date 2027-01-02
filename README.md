# Imran Nazir's portfolio

Personal portfolio site built with Next.js 14 (App Router), React 18, TypeScript and Tailwind CSS. It is exported as static files and hosted on Netlify at https://meimran.netlify.app.

## Pages

- `/`: hero, featured work (llm-d, merged open-source PRs, voice agent), inference stack diagram, about, experience, writing, stack, projects and contact.
- `/anatomy`: "Anatomy of a token", a walk through the serving node and a B200.
- `/stack`: the inference stack as an interactive 3D scene.

## Development

Requires Node.js 20 (Netlify builds with Node 20, see `netlify.toml`).

```sh
npm install
npm run dev     # http://localhost:3000
npm run build   # static export to out/
npm run lint
```

## Where things live

- `components/`: page sections and figures.
- `components/Snowfall.tsx`: the snowfall overlay. Its settings are in the `SNOW` object at the top.
- `components/stackTopology.ts`: the inference topology, shared by the 2D diagram and the 3D scene.
- `anatomy/`: scripts that generate the drawings in `components/generated/`.
- `public/`: photo, social card (`og.png`) and article thumbnails.

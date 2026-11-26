# My Personal Portfolio
Welcome!

This is a website built for displaying my personal portfolio. Visits and feedback are always appreciated. Feel free to reach out as my contact information is also listed.

## Tech Stack
- [Next.js](https://nextjs.org) v16 (App Router)
- React v19
- TypeScript v5
- [Tailwind CSS](https://tailwindcss.com) v4
- WebGL2: Parallax net visuals adapted from [Vanta.js](https://www.vantajs.com) NET without three.js

## Getting Started
*Requires Node.js 20.9 or later.

### 1. Clone the Repository
```bash
git clone https://github.com/rymatata/rymata-portfolio.git
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run the Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
```

### 5. Lint and Type Check
```bash
npm run check
```

## Project Architecture
```
rymata-portfolio/
├── public/                                     # Static assets, served from "/"
│   ├── images/
│   └── logos/                                  # Full-color skill logos, lowercase kebab-case
│       ├── data-tools/  frameworks-libs/  markup-format/
│       ├── programming-langs/  software/
│       ├── linkedin/                           # Temporary: path moves into code, then delete
│       └── loyola/
│
├── src/
│   ├── app/                                    # App Router: routes, layouts, global CSS
│   │   ├── layout.tsx                          # Root layout
│   │   ├── globals.css                         # Tailwind import, @theme tokens
│   │   ├── not-found.tsx                       # Custom 404
│   │   ├── (fixed)/                            # Viewport-locked pages
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx                        # /
│   │   │   ├── contact/                        # /contact
│   │   │   ├── projects/page.tsx               # /projects
│   │   │   └── resume/page.tsx                 # /resume
│   │   └── (scroll)/                           # Normally scrolling pages
│   │       ├── layout.tsx
│   │       └── about/page.tsx                  # /about
│   │
│   ├── components/
│   │   ├── layout/                             # Persistent components: SideNav, RouteBackground, ScrollNet (site scrollbar for scrolling pages), etc.
│   │   │                                       #   ScrollNet's ScrollSection is each section's jump target; its ScrollReveal holds a part hidden until the scroll reaches it
│   │   ├── ui/                                 # Shared primitives: AccentText, Paragraph, SplitText (letter-by-letter flip or fade), Spotlight, Tilt, etc.
│   │   ├── contact/                            # ContactForm (client: react-hook-form + zod)
│   │   └── about/  home/  projects/  resume/   # Page-specific components
│   │
│   └── lib/
│       ├── data/                               # Site content as typed TS
│       ├── intro.ts                            # First-load Home intro: pre-paint <head> script and data-intro gate (tokens in globals.css)
│       ├── scroll-net.ts                       # ScrollNet's column layout, drift, and dot shading, plus its noscript fallback
│       ├── schemas/contact.ts                  # Zod schema shared by ContactForm and actions.ts
│       ├── parallax-net/                       # Vanta NET in raw WebGL2: shaders and gpu (painter shared by both renderers)
│       │                                       #   3D route background (per-variant NET/CAMERA in scene.ts): scene, motion (shared by every variant), renderer
│       │                                       #   2D About headshot net (FLAT_NET, own clock): flat-scene, flat-renderer
│       └── hooks/                              # Custom React hooks: useScrollSpy (the section the scroll has reached, and the ScrollReveal parts it has passed, for ScrollNet)
│
├── next.config.ts
├── tsconfig.json                               # Strict mode, "@/*" → "./src/*"
├── postcss.config.mjs                          # Tailwind 4 plugin only
└── eslint.config.mjs
```

## Scripts
| Command             | Description                                      |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start the development server with hot reload     |
| `npm run build`     | Create a production build                        |
| `npm run start`     | Serve the production build locally               |
| `npm run lint`      | Check the code with ESLint                       |
| `npm run lint:fix`  | Fix ESLint issues automatically where possible   |
| `npm run typecheck` | Generate route types and type-check the project  |
| `npm run check`     | Run `lint` and `typecheck` together              |

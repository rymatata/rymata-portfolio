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
│   │   ├── layout/                             # Persistent components: SideNav, RouteBackground, ParallaxNet (route net), IntroGate (ends the first-load intro), ScrollNet (site scrollbar for scrolling pages)
│   │   │                                       #   RouteBackground starts the net morph into About as the route changes
│   │   │                                       #   ScrollNet's ScrollSection is each section's jump target; its ScrollReveal holds a part hidden until the scroll reaches it
│   │   │                                       #   NavLink holds a click while a ScrollNet page plays its exit: every part in view leaves in reverse reveal order, then the route changes
│   │   ├── ui/                                 # Shared primitives: AccentText, BannerText, Paragraph, SplitText (letter-by-letter flip or fade), Spotlight, Tilt, etc.
│   │   │                                       #   BannerExit slides the corner banner out its side as its page unmounts, and back in on each return
│   │   ├── contact/                            # ContactForm (client: react-hook-form + zod)
│   │   ├── about/                              # About sections, ExperienceEntry, SkillCategoryEntry, and Headshot + HeadshotNet (where the net morph lands; on the scroll exit the net fades, then the photo sinks out)
│   │   └── home/  projects/  resume/           # Page-specific components
│   │
│   └── lib/
│       ├── data/                               # Site content as typed TS
│       ├── intro.ts                            # First-load Home intro: pre-paint <head> script and data-intro gate (tokens in globals.css)
│       ├── net-morph.ts                        # Net morph from Home, Projects, or Resume into About: gather and spread clocks, and the headshot anchor
│       ├── banner-exit.ts                      # A corner banner's copy sliding back out its side as its page unmounts
│       ├── scroll-net.ts                       # ScrollNet's column layout, drift, and dot shading, plus its noscript fallback
│       ├── scroll-leave.ts                     # Scroll exit out of a ScrollNet page: data-leave gate, each part in view's step, and the held NavLink navigation (tokens in globals.css)
│       ├── schemas/contact.ts                  # Zod schema shared by ContactForm and actions.ts
│       ├── parallax-net/                       # Vanta NET in raw WebGL2: shaders and gpu (painter shared by both renderers)
│       │                                       #   3D route background (per-variant NET/CAMERA in scene.ts): scene, motion (shared by every variant), renderer
│       │                                       #   2D About headshot net (FLAT_NET, own clock): flat-scene, flat-renderer
│       │                                       #   Both renderers can gather their points into one spot for the net morph
│       └── hooks/                              # Custom React hooks: useScrollSpy (the section the scroll has reached, and the ScrollReveal parts it has passed, for ScrollNet),
│                                               #   useNetMorph (the running net morph, for ParallaxNet)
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

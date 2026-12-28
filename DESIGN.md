# Design system

Tokens and components live in `public/base.css`. The studio (`public/admin/admin.css`) and every page style sheet build on them, so change a token there and everything follows.

| File | Loaded on |
| --- | --- |
| `base.css` | Every page and the studio: tokens, type, buttons, forms, header, footer, colour fields |
| `site.css` | Pages made of sections |
| `article.css` | Blog and Resources |
| `work.css` | Simulations, projects, checkout |

**Colour.** Ink `#132B4F`, blue `#2652D5` for actions and links, teal `#16856B` for progress and success, amber `#E8A13A` for highlights. Tints: ice, soft amber, soft teal. Colour fields (`g-wash`, `g-amber`, `g-teal`, `g-soft`, `g-navy`) sit behind product illustrations and closing sections.

**Type.** Newsreader for headings, Inter for everything else, Plus Jakarta Sans for the wordmark only. All fonts are served from the site.

**Layout.** 1240px container with 24px side padding. Cards have a 16 to 24px radius. Header menus turn into one menu button below 1240px. Sections stack below 760 to 860px.

**Buttons.** `b-solid` for the one main action in a view, `b-line` for others, `b-ghost` on pictures. They press down by 3px. Controls are at least 44px tall on the public site.

**Motion.** 180 to 300ms, for feedback and changes of state. Colour fields drift slowly. All of it stops when the visitor asks for reduced motion.

**Words.** Say what the thing does. Buttons name the action. Errors say what happened and what to do next. Sample data is labelled as illustrative. No invented customers, numbers or promises.

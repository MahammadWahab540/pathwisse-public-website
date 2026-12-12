# Pathwisse sitemap

All 39 requested route patterns are present: 33 top-level pages including homepage and 6 slug templates. The generated site has 120 concrete routes (the original 69 plus Experience, Pricing checkout, company brief and the Resources publication). The canonical registry is src/catalog.mjs.

| Route | Purpose | Template |
|---|---|---|
| / | Homepage | Original interactive experience |
| /career-paths | Career paths | Catalogue + slug template |
| /roadmaps | Roadmaps | Catalogue + slug template |
| /skills | Skills | Catalogue + slug template |
| /job-simulations | Job simulations | Catalogue + slug template |
| /projects | Real-world projects | Catalogue + slug template |
| /labs | Interactive labs | Catalogue + slug template |
| /assessments | Capability assessments | Catalogue / editorial |
| /challenges | Practical challenges | Catalogue / editorial |
| /community | Community | Purpose-specific page |
| /mentorship | Mentorship | Purpose-specific page |
| /resources | Resources | Purpose-specific page |
| /guides | Career guides | Catalogue / editorial |
| /library | Knowledge library | Catalogue / editorial |
| /blog | Blog | Catalogue / editorial |
| /insights | Industry insights | Catalogue / editorial |
| /tools | Professional tools | Catalogue / editorial |
| /startups | Startup directory | Catalogue / editorial |
| /updates | Product updates | Catalogue / editorial |
| /ideas | Community ideas | Purpose-specific page |
| /institutions | Institutions | Purpose-specific page |
| /companies | Companies | Purpose-specific page |
| /about | About Pathwisse | Purpose-specific page |
| /contact | Contact | Purpose-specific page |
| /help | Help centre | Purpose-specific page |
| /pricing | Pricing | Purpose-specific page |
| /login | Log in | Purpose-specific page |
| /signup | Sign up | Purpose-specific page |
| /privacy | Privacy policy | Purpose-specific page |
| /terms | Terms of service | Purpose-specific page |
| /refund-policy | Refund policy | Purpose-specific page |
| /personalised-learning | Personalised learning | Purpose-specific page |
| /career-discovery | Career discovery | Purpose-specific page |
| /career-paths/:slug | Career paths detail | Dynamic template |
| /roadmaps/:slug | Roadmaps detail | Dynamic template |
| /skills/:slug | Skills detail | Dynamic template |
| /job-simulations/:slug | Job simulations detail | Dynamic template |
| /projects/:slug | Real-world projects detail | Dynamic template |
| /labs/:slug | Interactive labs detail | Dynamic template |

## Navigation
Career Paths → discovery, roadmaps, personalised learning, simulations, projects. Skills → catalogue, labs, assessments, challenges, tools. Resources → guides, library, blog, insights, community, mentorship, startups. Pricing and auth remain direct. Footer links every top-level route.

## Concrete detail URLs
- /career-paths/product-manager
- /career-paths/growth-marketing
- /career-paths/ai-engineer
- /career-paths/forward-deployed-engineer
- /career-paths/ai-agents-developer
- /career-paths/ai-system-design-engineer
- /roadmaps/product-manager
- /roadmaps/growth-marketing
- /roadmaps/ai-engineer
- /roadmaps/forward-deployed-engineer
- /roadmaps/ai-agents-developer
- /roadmaps/ai-system-design-engineer
- /skills/user-research
- /skills/prioritization
- /skills/prds-and-specs
- /skills/metrics
- /skills/positioning
- /skills/funnel-analytics
- /skills/acquisition
- /skills/copywriting
- /skills/python
- /skills/apis
- /skills/llm-systems
- /skills/evaluation
- /skills/structured-problem-solving
- /skills/data-storytelling
- /skills/ai-and-systems
- /skills/experimentation
- /job-simulations/product-manager
- /job-simulations/growth-marketing
- /job-simulations/ai-engineer
- /projects/product-manager
- /projects/growth-marketing
- /projects/ai-engineer
- /labs/vector-search
- /labs/experiment-lab

## SEO
Server-rendered HTML, canonical URLs, titles, descriptions, WebPage structured data, XML sitemap and robots.txt. Draft legal/auth pages are noindex and excluded from sitemap; filtered URLs are noindex. Unknown paths return HTTP 404. Do not deploy publicly before legal and content review.

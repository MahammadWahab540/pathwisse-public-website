/**
 * The one description of every page section. The CMS builds its form from it, the API validates
 * and cleans saved pages with it, and sections.mjs renders the result.
 * Field types: text, area, link {label, href}, image {src, alt}, select, icon, visual, check, list, lines, rich, block, number.
 */
const tones = [['plain', 'White'], ['cool', 'Cool tint'], ['warm', 'Warm tint'], ['navy', 'Navy']];
const frames = [['wash', 'Blue'], ['amber', 'Amber'], ['teal', 'Green'], ['soft', 'Soft']];
const tints = [['', 'White'], ['ice', 'Ice blue'], ['amber', 'Soft amber'], ['teal', 'Soft green'], ['navy', 'Navy'], ['panel', 'Lighter navy'], ['blue', 'Blue'], ['gold', 'Amber']];
export const imageNames = ['hero', 'amber', 'night', 'path1', 'path2', 'band', 'wide'];
const f = (k, label, t = 'text', more = {}) => ({ k, label, t, ...more });
const title = f('title', 'Heading', 'text', { max: 160 });
const lead = f('lead', 'Supporting text', 'area', { max: 400 });
const cta = (k = 'cta', label = 'Button') => f(k, label, 'link');
const tone = f('tone', 'Background', 'select', { opts: tones });
const points = f('points', 'Points, one per line', 'lines', { max: 160, count: 12 });
const picture = f('image', 'Background picture', 'image');

export const sectionTypes = {
  hero_scene: { name: 'Picture hero', about: 'Full-width picture with the main heading and a product illustration.', icon: 'openbook', fields: [title, lead, cta('primary', 'Main button'), cta('secondary', 'Second button'), points, picture, f('visual', 'Illustration', 'visual'), f('align', 'Text position', 'select', { opts: [['center', 'Centred'], ['left', 'Left']] }), f('sky', 'Sky colour', 'select', { opts: [['blue', 'Deep blue'], ['day', 'Day blue'], ['dusk', 'Dusk']] }), f('tabs', 'Illustration tabs (replaces the single illustration)', 'list', { count: 8, of: [f('label', 'Tab name'), f('visual', 'Illustration', 'visual')], itemName: 'Tab' })] },
  hero_split: { name: 'Product hero', about: 'Heading on the left, illustration on a picture on the right.', icon: 'case', fields: [title, lead, cta('primary', 'Main button'), cta('secondary', 'Second button'), f('visual', 'Illustration', 'visual'), picture, f('tone', 'Colour', 'select', { opts: [['navy', 'Navy'], ['amber', 'Amber'], ['teal', 'Green'], ['blue', 'Blue'], ['dusk', 'Dusk']] })] },
  hero_page: { name: 'Page heading', about: 'A simple page heading with breadcrumbs.', icon: 'document', fields: [title, lead, cta('primary', 'Main button'), cta('secondary', 'Second button')] },
  cards: { name: 'Cards', about: 'A grid of linked cards.', icon: 'office', fields: [title, lead, tone, f('columns', 'Cards per row', 'select', { opts: [['3', 'Three'], ['2', 'Two'], ['4', 'Four']] }), f('items', 'Cards', 'list', { count: 24, itemName: 'Card', of: [f('title', 'Card heading'), f('text', 'Text', 'area', { max: 300 }), cta('cta', 'Link'), f('tint', 'Colour', 'select', { opts: tints }), f('icon', 'Icon', 'icon'), f('image', 'Picture', 'image'), f('badge', 'Badge'), f('meta', 'Facts, one per line', 'lines', { count: 5, max: 60 }), f('visual', 'Illustration', 'visual'), f('wide', 'Full-width card', 'check')] }), cta('cta', 'Button below the cards')] },
  features: { name: 'Feature rows', about: 'Text beside an illustration. The sides alternate.', icon: 'openbook', fields: [f('tone', 'Background', 'select', { opts: tones.slice(0, 2) }), f('flip', 'Start with the illustration on the left', 'check'), f('items', 'Rows', 'list', { count: 12, itemName: 'Row', of: [f('eyebrow', 'Small label'), f('title', 'Heading'), f('text', 'Text', 'area', { max: 500 }), points, cta(), f('visual', 'Illustration', 'visual'), f('frame', 'Frame colour', 'select', { opts: frames }), f('image', 'Picture instead of an illustration', 'image')] })] },
  icon_row: { name: 'Icon row', about: 'Up to four short points with icons.', icon: 'nodes', fields: [title, tone, f('items', 'Points', 'list', { count: 8, itemName: 'Point', of: [f('icon', 'Icon', 'icon'), f('title', 'Text', 'text', { max: 140 }), f('text', 'More detail', 'area', { max: 240 })] })] },
  icon_list: { name: 'Explained list', about: 'A heading beside a list with icons.', icon: 'bars', fields: [title, lead, tone, f('items', 'Items', 'list', { count: 12, itemName: 'Item', of: [f('icon', 'Icon', 'icon'), f('title', 'Heading'), f('text', 'Text', 'area', { max: 300 })] })] },
  timeline: { name: 'Timeline', about: 'Steps in order, such as weeks of a roadmap.', icon: 'map', fields: [title, lead, f('items', 'Steps', 'list', { count: 16, itemName: 'Step', of: [f('when', 'When'), f('title', 'Heading'), f('text', 'Text', 'area', { max: 300 })] })] },
  pillars: { name: 'Three pillars', about: 'Three bold coloured panels.', icon: 'paths', fields: [title, tone, f('items', 'Panels', 'list', { count: 4, itemName: 'Panel', of: [f('title', 'Heading'), f('text', 'Text', 'area', { max: 240 }), cta(), f('tint', 'Colour', 'select', { opts: tints })] })] },
  selector: { name: 'Choose a focus', about: 'Visitors pick an option and see the matching product.', icon: 'target', fields: [title, lead, f('items', 'Options', 'list', { count: 6, itemName: 'Option', of: [f('label', 'Option'), f('title', 'Result heading'), f('text', 'Result text', 'area', { max: 240 }), cta()] })] },
  journey: { name: 'Journey', about: 'Four connected stages on a path.', icon: 'paths', fields: [title, cta(), f('items', 'Stages', 'list', { count: 4, itemName: 'Stage', of: [f('title', 'Heading'), f('text', 'Text', 'area', { max: 240 })] })] },
  showcase: { name: 'Product tour', about: 'Tabs that switch between illustrations.', icon: 'eye', fields: [title, lead, f('items', 'Tabs', 'list', { count: 8, itemName: 'Tab', of: [f('title', 'Tab name'), f('text', 'Text', 'area', { max: 200 }), f('visual', 'Illustration', 'visual')] })] },
  faq: { name: 'Questions', about: 'Questions that open to show answers.', icon: 'book', fields: [title, f('items', 'Questions', 'list', { count: 30, itemName: 'Question', of: [f('q', 'Question', 'text', { max: 200 }), f('a', 'Answer', 'area', { max: 1500 })] })] },
  cta_band: { name: 'Call to action', about: 'A band with a heading and a button.', icon: 'arrow', fields: [title, f('text', 'Text', 'area', { max: 300 }), cta(), f('tone', 'Colour', 'select', { opts: [['navy', 'Navy'], ['warm', 'Amber tint'], ['cool', 'Cool tint'], ['blue', 'Blue']] })] },
  cta_scene: { name: 'Picture call to action', about: 'A closing scene with a picture.', icon: 'arrow', fields: [title, f('text', 'Text', 'area', { max: 300 }), cta(), picture] },
  saved_block: { name: 'Saved call to action', about: 'Shows a call to action you manage in one place.', icon: 'link', fields: [f('block', 'Which one', 'block')] },
  text: { name: 'Text', about: 'Headings, paragraphs, lists, pictures and quotes.', icon: 'document', fields: [title, f('body', 'Text', 'rich'), f('narrow', 'Reading width', 'check')] },
  picture: { name: 'Picture', about: 'One picture with a caption.', icon: 'office', fields: [f('image', 'Picture', 'image'), f('caption', 'Caption', 'text', { max: 240 })] },
  posts: { name: 'Articles', about: 'Shows published articles automatically.', icon: 'openbook', fields: [title, tone, f('collection', 'From', 'select', { opts: [['resources', 'Resources'], ['blog', 'Blog'], ['all', 'Both']] }), f('category', 'Only this category (web address name)'), f('pick', 'Or choose articles, one web address name per line', 'lines', { count: 12, max: 120 }), f('count', 'How many', 'number', { min: 1, max: 24 }), f('featured', 'Show the first one large', 'check'), f('label', 'Label on the large article'), cta('cta', 'Button')] },
  newsletter: { name: 'Newsletter sign-up', about: 'Email sign-up with consent.', icon: 'mail', fields: [title, f('text', 'Text', 'area', { max: 300 })] },
  contact_form: { name: 'Contact form', about: 'Messages arrive in Enquiries.', icon: 'mail', fields: [title, lead] },
  demo_form: { name: 'Demo request', about: 'Three-step demo request with date and time.', icon: 'calendar', fields: [title, lead, f('audience', 'For', 'select', { opts: [['business', 'Business'], ['education', 'Institutions']] })] },
  pricing: { name: 'Pricing plans', about: 'Plan cards with an optional comparison table.', icon: 'chart', fields: [f('items', 'Plans', 'list', { count: 4, itemName: 'Plan', of: [f('title', 'Plan name'), f('badge', 'Badge'), f('price', 'Price'), f('per', 'Price note'), f('text', 'Text'), points, cta(), f('tint', 'Colour', 'select', { opts: tints })] }), f('note', 'Note below the plans', 'area', { max: 500 }), cta('link', 'Link after the note')] },
  compare: { name: 'Comparison table', about: 'Compare plans row by row.', icon: 'bars', fields: [title, lead, f('columns', 'Column names, one per line', 'lines', { count: 5, max: 40 }), f('highlight', 'Highlighted column number', 'number', { min: 0, max: 5 }), f('items', 'Rows', 'list', { count: 40, itemName: 'Row', of: [f('title', 'Row name'), f('cells', 'Cells, one per line. Use “yes” for a tick and “no” for not included', 'lines', { count: 5, max: 60 })] })] },
  tool: { name: 'Interactive tool', about: 'One of the working tools on the site.', icon: 'lab', fields: [title, lead, f('tool', 'Tool', 'select', { opts: [['discovery', 'Career discovery'], ['pace', 'Learning pace planner'], ['mentorship', 'Mentorship checklist'], ['ideas', 'Idea notes'], ['live-career', 'Live career catalogue'], ['live-skill', 'Live skill catalogue'], ['skill-practice', 'Skill checklist (skill pages only)'], ...['ai-engineer', 'product-manager', 'growth-marketing'].flatMap(r => [['career-paths', 'Career path exercise'], ['roadmaps', 'Roadmap exercise'], ['job-simulations', 'Job simulation'], ['projects', 'Project brief']].map(([t, n]) => [`${t}/${r}`, `${n}: ${r.replace('-', ' ')}`])), ['labs/vector-search', 'Lab: vector search'], ['labs/experiment-lab', 'Lab: experiment sizing']] })] },
  catalogue: { name: 'Catalogue', about: 'A searchable list from the course catalogue.', icon: 'search', fields: [title, f('type', 'Show', 'select', { opts: [['career-paths', 'Career paths'], ['roadmaps', 'Roadmaps'], ['skills', 'Skills'], ['job-simulations', 'Job simulations'], ['projects', 'Projects'], ['labs', 'Labs'], ['assessments', 'Assessments'], ['startups', 'Startups']] })] },
};
export const auditNames = Object.fromEntries(Object.entries(sectionTypes).map(([k, v]) => [k, v.name]));

const cut = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);
const okLink = s => /^#[\w-]*$|^\/(?![/\\])[^\s\\]*$|^mailto:[^\s<>]+$|^tel:[^\s<>]+$|^https?:\/\/[^\s<>"]+$/i.test(s);
const okImage = s => imageNames.includes(s) || /^\/(?![/\\])[^\s"'<>\\]*$/.test(s) || /^https:\/\/[^\s"'<>]+$/.test(s);
export function cleanField(field, v, problems, where) {
  switch (field.t) {
    case 'area': return cut(v, field.max || 2000).trim();
    case 'check': return v === true;
    case 'number': { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(field.max ?? 100, Math.max(field.min ?? 0, n)) : field.min ?? 0; }
    case 'select': return field.opts.some(([k]) => k === v) ? v : field.opts[0][0];
    case 'icon': case 'visual': return /^[a-z0-9]{0,30}$/.test(String(v ?? '')) ? String(v ?? '') : '';
    case 'block': return /^[\w-]{0,40}$/.test(String(v ?? '')) ? String(v ?? '') : '';
    case 'lines': return (Array.isArray(v) ? v : String(v ?? '').split('\n')).map(x => cut(x, field.max || 200).trim()).filter(Boolean).slice(0, field.count || 20);
    case 'link': {
      const label = cut(v?.label, 80).trim(), href = cut(v?.href, 500).trim();
      if (!label && !href) return null;
      if (!label || !href) problems.push(`${where}: a button needs both a label and a link.`);
      else if (!okLink(href)) problems.push(`${where}: “${href}” is not a link the site can use. Start with / or https://.`);
      return { label, href };
    }
    case 'image': {
      const src = cut(v?.src, 500).trim();
      if (!src) return null;
      if (!okImage(src)) problems.push(`${where}: that picture address is not allowed. Choose one from the media library.`);
      return { src, alt: cut(v?.alt, 240).trim() };
    }
    case 'list': return (Array.isArray(v) ? v : []).slice(0, field.count || 20).map((x, i) => Object.fromEntries(field.of.map(g => [g.k, cleanField(g, x?.[g.k], problems, `${where}, ${field.itemName || 'item'} ${i + 1}`)])));
    case 'rich': return v && typeof v === 'object' && v.type === 'doc' ? v : { type: 'doc', content: [] };
    default: return cut(v, field.max || 200).trim();
  }
}
/** Returns { sections, problems }. Unknown section types are dropped and reported. */
export function cleanSections(list) {
  const problems = [], sections = [];
  for (const [i, s] of (Array.isArray(list) ? list : []).slice(0, 40).entries()) {
    if (!Object.hasOwn(sectionTypes, s?.type)) { problems.push(`Section ${i + 1} has an unknown type.`); continue; }
    const t = sectionTypes[s.type], props = {};
    for (const field of t.fields) props[field.k] = cleanField(field, s.props?.[field.k], problems, `Section ${i + 1} (${t.name})`);
    sections.push({ id: /^[\w-]{1,40}$/.test(s.id || '') ? s.id : `s${i + 1}`, type: s.type, hidden: s.hidden === true, props });
  }
  return { sections, problems };
}
export const blankSection = type => ({ id: 's' + Math.random().toString(36).slice(2, 9), type, props: Object.fromEntries(sectionTypes[type].fields.map(x => [x.k, cleanField(x, undefined, [], '')])) });

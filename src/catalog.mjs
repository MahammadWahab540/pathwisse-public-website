import {resourceRoutes} from './experience/engine.mjs';
import { previews } from './preview-data.mjs';
export const slug = s => s.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const roles = [
 ['product-manager','Product Manager','Business & product','Product management','pm','preview'],
 ['growth-marketing','Growth & Marketing','Business & product','Growth','growth','preview'],
 ['ai-engineer','AI Engineer','Technology','AI engineering','ai','preview'],
 ['forward-deployed-engineer','Forward Deployed Engineer','Technology','AI engineering',null,'upcoming'],
 ['ai-agents-developer','AI Agents Developer','Technology','AI engineering',null,'upcoming'],
 ['ai-system-design-engineer','AI System Design Engineer','Technology','AI engineering',null,'upcoming']
].map(([slug,title,domain,family,key,status])=>({slug,title,domain,family,key,status,description:key?previews[key].description:'Explore the role; published curriculum availability has not been confirmed.'}));
const item=(slug,title,description,status='preview',extra={})=>({slug,title,description,status,...extra});
export const skills = [...new Map(roles.filter(r=>r.key).flatMap(r=>previews[r.key].skills.map(s=>[slug(s),item(slug(s),s,`Practice ${s.toLowerCase()} in the context of a career.`, 'preview',{category:r.domain})]))).values(), ...['Structured Problem Solving','Data Storytelling','AI & Systems','Experimentation'].map(s=>item(slug(s),s,`Explore the foundations of ${s.toLowerCase()}.`))];
export const projects=roles.filter(r=>r.key).map(r=>item(r.slug,previews[r.key].project,previews[r.key].description,'preview',{role:r.slug,category:r.domain}));
export const simulations=roles.filter(r=>r.key).map(r=>item(r.slug,`${r.title} incident`,previews[r.key].sim.prompt,'preview',{role:r.slug,category:r.domain}));
export const labs=[item('vector-search','Vector search explorer','Adjust a query and inspect similarity scores.'),item('experiment-lab','Experiment sizing','Explore how traffic and conversion assumptions change expected outcomes.')];
export const guides=[item('choose-a-role','Choose a role, not a course','Compare work, skill requirements and deliverables.','guide'),item('build-proof','Build evidence of your skills','Use a rubric, document decisions and show the work.','guide'),item('learning-pace','Plan a realistic learning week','Set weekly capacity before committing to a roadmap.','guide')];
export const blogPosts=[
 item('what-happens-when-a-system-grows','What happens when a system grows?','Explore, by changing real inputs, how caching, latency and load interact as your product scales from hundreds to millions of users.','guide',{category:'System Design',readTime:'7 min read',featured:true,cta:['/labs/experiment-lab','Open interactive labs →'],sections:[
  {id:'the-scaling-wall',heading:'Why latency climbs nonlinearly under load',body:'At 500 requests per second, direct database reads feel instantaneous. As concurrent traffic grows past 5,000 req/s, connection pools saturate and tail latency spikes.'},
  {id:'caching-tradeoffs',heading:'How a cache absorbs repeated reads',body:'Serving 87% of read traffic from an in-memory cache cuts average latency down to ~42 ms while shielding the primary database from redundant queries.',code:'avg_latency = (hit_rate * cache_ms) + ((1 - hit_rate) * db_ms)'},
  {id:'invalidation-and-limits',heading:'Know where the model breaks',body:'Caches do not speed up uncached writes or cold cache misses. Plan explicit TTLs and invalidation boundaries before shipping.'}
 ]}),
 item('building-human-infrastructure','Building human infrastructure','Why the next decade of tech is not just about tools and models, but about creating environments where people consistently get better.','guide',{category:'Learning',readTime:'8 min read',art:'steps',cta:['/about','Read about Pathwisse →'],sections:[
  {id:'environments-shape-skill',heading:'Environments compound capability',body:'Tools evolve every quarter, but structured feedback loops, realistic constraints, and deliberate practice compound across an entire career.'},
  {id:'visible-causality',heading:'Make progress inspectable',body:'When learners can test an idea, see immediate consequences, and review concrete artifacts, capability becomes tangible.'}
 ]}),
 item('work-of-forward-deployed-engineer','The work of a forward deployed engineer','A first-principles look at a fast-emerging role that sits at the intersection of product, engineering and real customer impact.','guide',{category:'Careers',readTime:'10 min read',art:'desk',cta:['/career-paths/ai-engineer','Explore engineering roadmap →'],sections:[
  {id:'understand-and-build',heading:'Understand before writing infrastructure',body:'Forward deployed engineers sit directly with customer workflows: understanding bottlenecks, prototyping fast, deploying safely, and measuring real adoption.'},
  {id:'production-rigor',heading:'Bridge prototype speed and reliability',body:'Idempotent endpoints, observability, and clear handoff rubrics turn rapid prototypes into durable systems.'}
 ]}),
 item('why-feedback-changes-everything','Why feedback changes everything','How short, frequent feedback loops turn learning into compounding progress, in careers, products and life.','guide',{category:'Engineering',readTime:'7 min read',art:'loop',cta:['/job-simulations','Try a job simulation →'],sections:[
  {id:'build-learn-loop',heading:'Shorten the Build → Feedback → Learn loop',body:'Shipping a small artifact, observing what happens, and adjusting immediately produces faster mastery than months of unverified study.'},
  {id:'rubric-critique',heading:'Specific critique beats vague praise',body:'Structured rubrics and peer teardowns surface exact blind spots so every iteration improves judgment.'}
 ]}),
 item('choose-a-role','Choose a role, not a course','Compare real daily work, skill dependencies, and deliverables before committing months to a curriculum.','guide',{category:'Careers',readTime:'4 min read',art:'steps',cta:['/career-discovery','Explore career discovery →'],sections:[
  {id:'why-titles-mislead',heading:'Why job titles mislead early decisions',body:'Two roles with similar titles often involve completely different weekly decisions, constraints, and artifacts.'},
  {id:'compare-artifacts',heading:'Compare the artifacts each role produces',body:'Write down three concrete deliverables you would enjoy producing weekly and inspect the skills behind them.'}
 ]}),
 item('build-proof','Build evidence of your skills','Use a rubric, document trade-offs, and turn completed projects into inspectable capability proof.','guide',{category:'Product',readTime:'4 min read',art:'loop',cta:['/projects','Inspect project briefs →'],sections:[
  {id:'beyond-certificates',heading:'Why completion certificates fall short',body:'Attendance rarely demonstrates how you frame constraints, handle edge cases, or justify trade-offs under review.'},
  {id:'evidence-ledger',heading:'Structure every project as an evidence record',body:'Document the problem, constraints, alternatives considered, and test results against an explicit rubric.'}
 ]})
];
export const sections={
 experience:['Experience','Get experience before the job title.','Job simulations, company challenges and real projects.'],
 'career-paths':['Career paths','Discover the work you want to do.','Explore roles through their skills, learning experiences and evidence.',roles],
 roadmaps:['Roadmaps','A direction, then a plan.','Explore how foundations connect to practice and proof.',roles],
 skills:['Skills','Build a skill with a purpose.','Follow skills into the careers and projects where they matter.',skills],
 'job-simulations':['Job simulations','Make the decision. See the consequence.','Practice realistic situations in a safe, clearly labelled simulation.',simulations],
 projects:['Real-world projects','Build something worth showing.','Explore illustrative briefs and their expected deliverables.',projects],
 labs:['Interactive labs','Understand by changing the system.','Manipulate inputs and see their consequences immediately.',labs],
 assessments:['Capability assessments','Find out what you understand.','Try a sample knowledge check; no certification is awarded.',roles.filter(r=>r.key)],
 challenges:['Practical challenges','Small problems. Concrete evidence.','Use an incident or brief as a focused practice challenge.',simulations],
 community:['Community','A community that grows with you.','Explore the workspace community; public membership activity is not yet verified.'],
 mentorship:['Mentorship','Get a second perspective.','Review your work with a structured feedback checklist. Live availability is not confirmed.'],
 resources:['Resources','Useful things, connected.','Find guides, tools, articles and learning resources.'],
 guides:['Career guides','Make the next decision clearer.','Read practical guidance about choosing, learning and showing your skills.',guides],
 library:['Knowledge library','A library for understanding.','Browse reference material and practical learning notes.',guides],
 blog:['Blog','Ideas worth working through.','Original editorial previews; no attributed or fabricated articles.',blogPosts],
 insights:['Industry insights','Understand the changing work.','Explore how roles, skills and capability relate; no unverified market statistics.',guides],
 tools:['Professional tools','Make your thinking visible.','Use the planning and systems tools in the interactive labs.',labs],
 startups:['Startup directory','Discover the companies building tomorrow.','No verified startup listings have been published yet.',[]],
 updates:['Product updates','Follow what changes.','Only verified releases will be published here.',[]],
 ideas:['Community ideas','Suggest what should come next.','Collect your thoughts locally or contact the team when submissions are enabled.'],
 institutions:['Institutions','Connect learning to demonstrated capability.','Explore an institution partnership conversation, not a promise of placement.'],
 companies:['Companies','Discover capability through evidence.','Explore project-based collaboration and hiring conversations.'],
 about:['About Pathwisse','Potential is everywhere. Proof changes everything.','Pathwisse connects career discovery, practical learning, work and evidence.'],
 contact:['Contact','Start a conversation.','Send an inquiry when the contact service is configured.'],
 help:['Help centre','Find your next step.','Explore frequently asked questions and workspace links.'],
 pricing:['Pricing','Choose a membership with clarity.','Current membership prices and entitlements must be confirmed in the billing workspace.'],
 login:['Log in','Pick up where you left off.','Continue to the existing Pathwisse authentication service.'],
 signup:['Sign up','Start building your capability.','Create an account in the existing Pathwisse authentication service.'],
 privacy:['Privacy policy','Privacy policy','The approved privacy policy has not been supplied. This draft site is not a substitute for it.'],
 terms:['Terms of service','Terms of service','The approved terms have not been supplied.'],
 'refund-policy':['Refund policy','Refund policy','The approved refund policy has not been supplied. Confirm terms before purchase.'],
 'personalised-learning':['Personalised learning','A learning plan that fits your life.','Change your weekly capacity and see the illustrative schedule respond.'],
 'career-discovery':['Career discovery','What kind of work energises you?','Compare your interests with sample career directions. This is a heuristic, not a psychometric assessment.']
};
export const dynamic=['career-paths','roadmaps','skills','job-simulations','projects','labs','blog'];
export const routes=[...new Set(['/',...Object.keys(sections).filter(k=>k!=='login').map(k=>'/'+k),...dynamic.flatMap(k=>sections[k][3].map(x=>`/${k}/${x.slug}`)),'/pricing/checkout','/experience/companies',...resourceRoutes()])];
export function searchCatalog(type,q='',category='',page=1,limit=9){const list=Object.hasOwn(sections,type)?sections[type][3]||[]:[];const query=q.trim().toLowerCase();const matched=list.filter(x=>(!query||`${x.title} ${x.description} ${x.domain||''}`.toLowerCase().includes(query))&&(!category||(x.domain||x.category||x.status)===category));return {items:matched.slice((page-1)*limit,page*limit),total:matched.length,page,limit};}

import { previews } from './preview-data.mjs';
export const slug = s => s.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const roles = [
 // slug, title, domain, family, preview key, status, weeks, labs, projects, line
 ['forward-deployed-engineer','Forward Deployed Engineer','Technology','Customer engineering',null,'open',10,7,4,'Ship customer integrations, connectors and live prototypes.'],
 ['ai-system-design-engineer','System Design','Technology','Backend engineering',null,'open',9,6,4,'Design distributed storage, caching tiers and queues.'],
 ['ai-engineer','AI Engineer','Technology','AI engineering','ai','soon',8,6,4,'Build hybrid retrieval, structured outputs and evals.'],
 ['ai-agents-developer','Agentic AI','Technology','AI engineering',null,'soon',8,5,4,'Build agents that use tools, with approvals and guardrails.'],
 ['product-manager','Product Manager','Business & product','Product management','pm','preview',null,null,null,previews.pm.description],
 ['growth-marketing','Growth & Marketing','Business & product','Growth','growth','preview',null,null,null,previews.growth.description]
].map(([slug,title,domain,family,key,status,weeks,labs,projects,description])=>({slug,title,domain,family,key,status,weeks,labs,projects,description,category:domain}));
const item=(slug,title,description,status='preview',extra={})=>({slug,title,description,status,...extra});
const path=slug=>[roles.find(r=>r.slug===slug).title,'/career-paths/'+slug];
/** Skills shown in the design first, then the ones taught inside the interactive previews. */
export const skills = [
 item('sql','SQL','Ask clear questions of real tables, and check the answer before you share it.','open',{icon:'database',paths:[path('ai-system-design-engineer')],topics:['Joins that keep the right rows','Grouping and window functions','Reading a query plan','Checking a number before you share it']}),
 item('product-strategy','Product Strategy','Choose what to build, say what you will not build, and explain why.','open',{icon:'paths',paths:[path('product-manager')],topics:['Framing the problem','Choosing between options','Writing the trade-off down','Deciding what to measure']}),
 item('system-design','System Design','Design software that keeps working as more people use it.','open',{icon:'system',paths:[path('ai-system-design-engineer'),path('forward-deployed-engineer')],topics:['Data models and storage','Caching tiers','Queues and back-pressure','Failure and recovery']}),
 item('apis-and-webhooks','APIs & Webhooks','Connect two systems so messages arrive once, in order and signed.','open',{icon:'webhook',paths:[path('forward-deployed-engineer'),path('ai-engineer')],topics:['Signing each request','Handling repeats safely','Rate limits and retries','Explaining a failure to a customer']}),
 item('distributed-systems','Distributed Systems','Keep data right when machines, networks and timing go wrong.','open',{icon:'nodes',paths:[path('ai-system-design-engineer')],topics:['Partitioning and keys','Replication and consistency','Timeouts and retries','Tracing a slow request']}),
 item('hybrid-retrieval-and-evals','Hybrid Retrieval & Evals','Find the right passage, then prove the answer is good enough.','soon',{icon:'retrieval',paths:[path('ai-engineer')],topics:['Keyword and vector search together','Chunking that keeps meaning','Building a small test set','Measuring answers, not demos']}),
 item('agent-guardrails','Agent Guardrails','Let software act on its own, with limits a person can check.','soon',{icon:'guard',paths:[path('ai-agents-developer')],topics:['Tool permissions','Approval steps','Stopping conditions','Reading an agent’s log']}),
 ...[...new Map(roles.filter(r=>r.key).flatMap(r=>previews[r.key].skills.map(s=>[slug(s),item(slug(s),s,`Practise ${/^[A-Z]{2}/.test(s)||s==='Python'?s:s.toLowerCase()} the way it is used in ${r.title==='AI Engineer'?'an AI engineer’s':r.key==='pm'?'a product manager’s':'a growth marketer’s'} week.`,'preview',{category:r.domain,icon:'document',paths:[path(r.slug)]})]))).values()],
 ...[['Structured Problem Solving','Break an unclear problem into parts you can test.'],['Data Storytelling','Turn a finding into something a busy person acts on.'],['AI & Systems','See where AI fits inside a working system, and where it does not.'],['Experimentation','Test an idea at a size that gives a real answer.']].map(([s,d])=>item(slug(s),s,d,'preview',{icon:'book',paths:[]}))
].map(s=>({category:'Technology',...s}));
export const projects=roles.filter(r=>r.key).map(r=>item(r.slug,previews[r.key].project,previews[r.key].description,'preview',{role:r.slug,preview:r.key,category:r.domain}));
export const simulations=roles.filter(r=>r.key).map(r=>item(r.slug,`${r.title} incident`,previews[r.key].sim.prompt,'preview',{role:r.slug,preview:r.key,category:r.domain}));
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
/** Every catalogue with items, by the first part of its address. */
export const catalogues={'career-paths':roles,roadmaps:roles,skills,'job-simulations':simulations,projects,labs,assessments:roles.filter(r=>r.key),challenges:simulations,guides,library:guides,blog:blogPosts,insights:guides,tools:labs,startups:[],updates:[]};
export const dynamic=['career-paths','roadmaps','skills','job-simulations','projects','labs'];
export function searchCatalog(type,q='',category='',page=1,limit=9){const list=Object.hasOwn(catalogues,type)?catalogues[type]:[];const query=q.trim().toLowerCase();const matched=list.filter(x=>(!query||`${x.title} ${x.description} ${x.domain||''}`.toLowerCase().includes(query))&&(!category||(x.domain||x.category||x.status)===category));return {items:matched.slice((page-1)*limit,page*limit),total:matched.length,page,limit};}

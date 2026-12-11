import { Hono } from 'hono';
// @ts-expect-error The shared renderer is native ESM, tested directly under Node.
import { handle } from './service.mjs';
type Env = {ASSETS:{fetch(request:Request):Promise<Response>};SUPABASE_URL?:string;SUPABASE_PUBLISHABLE_KEY?:string;SUPABASE_SERVICE_ROLE_KEY?:string;ENABLE_INQUIRIES?:string;INQUIRY_RATE_LIMIT?:{limit(input:{key:string}):Promise<{success:boolean}>}};
const app=new Hono<{Bindings:Env}>();
app.all('*',c=>handle(c.req.raw,c.env,(path:string)=>c.env.ASSETS.fetch(new Request(new URL(path,c.req.url)))));
export default app;

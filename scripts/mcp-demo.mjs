import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const email=process.env.MCP_DEMO_EMAIL??'maker@ayush-demo.invalid',password=process.env.DEMO_PASSWORD;
if(!password)throw Error('Set DEMO_PASSWORD in the private .env');
const api='http://127.0.0.1:3001/api/v1',siteId=process.env.MCP_DEMO_SITE??'site-01';
const r=await fetch(api+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
if(!r.ok)throw Error('Login failed '+r.status);
const {token}=await r.json(),client=new Client({name:'nexus-local-demo',version:'0.5.0'});
try{
 await client.connect(new StreamableHTTPClientTransport(new URL(api+'/sites/'+encodeURIComponent(siteId)+'/mcp'),{requestInit:{headers:{Authorization:'Bearer '+token}}}));
 console.log('Tools:',(await client.listTools()).tools.map(t=>t.name));
 const result=await client.callTool({name:'list_accessible_records',arguments:{}});
 console.log(JSON.stringify(result.structuredContent,null,2));
}finally{await client.close()}

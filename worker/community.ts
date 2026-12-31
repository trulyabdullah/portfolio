import {actions, palette, reactions, type Entry, type Reaction} from '../shared/community.ts';
import {addressLimit, ApiError, body, checkOrigin, invalid, json, keyedDigest, unavailable, verifyChallenge, type Env} from './guards.ts';
import {requireProject} from './pair.ts';

const countries = new Set(('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' '));
const integer = (n:unknown,max:number):n is number=>typeof n==='number' && Number.isInteger(n) && n>=0 && n<max;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
function plain(value:unknown,max:number) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length>max ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]|<\/?[a-z][^>]*>/i.test(value)) throw invalid();
  return value.trim();
}
function only(query:URLSearchParams,key?:string) {
  for (const k of query.keys()) if (k!==key || query.getAll(k).length>1) throw invalid();
}

async function feed(db:D1Database,kind:'guest'|'ama',query:URLSearchParams) {
  only(query,'cursor');
  const cursor = query.get('cursor');
  const params:(string|number)[] = [kind];
  if (cursor!==null) {
    const [time,id,...extra] = cursor.split('.');
    if (!time || !/^\d{1,11}$/.test(time) || !id || !uuid.test(id) || extra.length) throw invalid();
    params.push(Number(time),id);
  }
  const {results} = await db.prepare(`SELECT id,body,alias,created_at${kind==='ama'?',answer':''} FROM submissions
    WHERE kind=? AND status='approved' ${kind==='ama'?"AND length(trim(answer))>0":''}
    ${cursor?'AND (created_at,id)<(?,?)':''} ORDER BY created_at DESC,id DESC LIMIT 21`)
    .bind(...params).all<Entry & {id:string}>();
  const last = results[19];
  const next = results.length>20 && last ? last.created_at+'.'+last.id : null;
  return json({items:results.slice(0,20).map(({id,...item})=>item),next});
}

async function totals(db:D1Database,slug:string) {
  const counts = {useful:0,clever:0,inspiring:0};
  const rows = await db.prepare('SELECT reaction,total FROM reaction_totals WHERE project=?').bind(slug).all<{reaction:Reaction;total:number}>();
  for (const row of rows.results) counts[row.reaction] = row.total;
  return counts;
}
export async function community(request:Request,env:Env,feature:string,send:typeof fetch) {
  const write = request.method==='POST';
  const readable = feature!=='submissions';
  const writable = feature!=='guestbook' && feature!=='ama';
  if (write ? !writable : request.method!=='GET' || !readable)
    throw new ApiError(405,'method','Method not allowed.');
  checkOrigin(request,env);
  if (env.COMMUNITY_ENABLED!=='true' || (feature==='map' && env.MAP_ENABLED!=='true') ||
      (feature==='pixels' && env.PIXELS_ENABLED!=='true')) throw unavailable();
  const db = env.DB;
  const query = new URL(request.url).searchParams;
  if (feature==='guestbook' || feature==='ama') return feed(db,feature==='ama'?'ama':'guest',query);
  only(query,feature==='reactions' && !write ? 'project' : undefined);
  if (write) await addressLimit(request,env,feature);
  const verify = (token:unknown,kind:keyof typeof actions)=>verifyChallenge(token,env,send,actions[kind]);

  if (feature==='submissions') {
    const data = await body(request,['kind','alias','body','token']);
    const kind = data.kind;
    if (kind!=='guest' && kind!=='ama' && kind!=='feedback') throw invalid();
    if (kind!=='guest' && Object.hasOwn(data,'alias')) throw invalid();
    const alias = data.alias===undefined || data.alias==='' ? null : plain(data.alias,40);
    const text = plain(data.body,kind==='feedback'?1000:500);
    await verify(data.token,kind);
    const receipt = crypto.randomUUID();
    await db.prepare(`INSERT INTO submissions(id,kind,alias,body,status,created_at) VALUES(?,?,?,?,'pending',unixepoch())`)
      .bind(receipt,kind,alias,text).run();
    return json({receipt},202);
  }
  if (feature==='pixels') {
    if (!write) return json((await db.prepare('SELECT x,y,color FROM pixels ORDER BY x,y').all()).results);
    const {x,y,color,token} = await body(request,['x','y','color','token']);
    if (!integer(x,32) || !integer(y,32) || !integer(color,palette.length)) throw invalid();
    await verify(token,'pixels');
    await db.prepare(`INSERT INTO pixels(x,y,color,updated_at) VALUES(?,?,?,unixepoch())
      ON CONFLICT(x,y) DO UPDATE SET color=excluded.color,updated_at=excluded.updated_at`).bind(x,y,color).run();
    return json({x,y,color});
  }
  if (feature==='map') {
    if (!write) return json((await db.prepare('SELECT code,total FROM countries WHERE total>=5 ORDER BY total DESC,code').all()).results);
    const {consent,token} = await body(request,['consent','token']);
    if (consent!==true) throw invalid();
    const code = request.cf?.country;
    if (typeof code!=='string' || !countries.has(code) || env.APP_ENV==='local' && request.cf?.colo==='DEV')
      throw new ApiError(400,'unknown_country','No country was available. Nothing was added.');
    await verify(token,'map');
    await db.prepare(`INSERT INTO countries(code,total) VALUES(?,1)
      ON CONFLICT(code) DO UPDATE SET total=total+1`).bind(code).run();
    return json({added:true});
  }
  if (!write) return json(await totals(db,await requireProject(env,query.get('project'))));
  const {project,reaction,nonce,token} = await body(request,['project','reaction','nonce','token']);
  if (typeof nonce!=='string' || !uuid.test(nonce) || !reactions.some(value=>value===reaction)) throw invalid();
  const slug = await requireProject(env,project);
  await verify(token,'reactions');
  const day = new Date().toISOString().slice(0,10);
  const voter = await keyedDigest(env,['vote',day,slug,nonce].join('|'));
  const result = await db.prepare('INSERT OR IGNORE INTO reaction_votes(project,voter_day,reaction,created_at) VALUES(?,?,?,unixepoch())')
    .bind(slug,voter,reaction).run();
  return json({added:result.meta.changes===1,totals:await totals(db,slug)});
}

export async function cleanupCommunity(db:D1Database) {
  const purge = (status:string,days:number)=>db.prepare(`DELETE FROM submissions WHERE id IN
    (SELECT id FROM submissions WHERE status=? AND created_at < unixepoch()-? ORDER BY created_at LIMIT 500)`)
    .bind(status,days*86400);
  await db.batch([
    purge('rejected',7),purge('pending',30),
    db.prepare(`DELETE FROM reaction_votes WHERE rowid IN (SELECT rowid FROM reaction_votes
      WHERE created_at < unixepoch()-172800 ORDER BY created_at LIMIT 500)`),
  ]);
}

// Paste this entire module in a Cloudflare Worker and bind a D1 database as DB.
// Set SITE to the origin of your Pages site, without a path or trailing slash.
const SITE = 'https://YOUR-USERNAME.github.io';
const validWeather = w => w === 'sunset' || w === 'storm';
const validName = n => /^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._'’-]{0,17}$/u.test(n);
const timeLimit = 60 * 60 * 1000;
const headers = {
  'Access-Control-Allow-Origin': SITE,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Vary': 'Origin'
};
const reply = (data, status = 200) => Response.json(data,{status,headers});
const invalid = () => reply({error:'Invalid race data.'},400);

export default {
  async fetch(request, env) {
    const url=new URL(request.url),method=request.method;
    const origin=request.headers.get('Origin');
    if ((origin && origin!==SITE) || (method!=='GET' && origin!==SITE)) {
      return reply({error:'Check the configured website origin.'},403);
    }
    if (method==='OPTIONS')return new Response(null,{status:204,headers});
    if (method==='GET' && url.pathname==='/')return reply({service:'Vajra Sprint',site:SITE,databaseBound:!!env.DB});
    if (!env.DB)return reply({error:'D1 binding DB is missing.'},503);
    const db=env.DB;
    try {
      if(method==='GET' && url.pathname==='/scores'){
        const weather=url.searchParams.get('weather');
        if(!validWeather(weather))return invalid();
        const {results}=await db.prepare(
          'SELECT name,total,lap,RANK() OVER (ORDER BY total) AS rank FROM vajra_best WHERE weather=? ORDER BY total,driver LIMIT 50'
        ).bind(weather).all();
        return reply({rows:results});
      }
      if(method!=='POST'||!['/sessions','/scores'].includes(url.pathname))return reply({error:'Unknown route.'},404);
      if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return invalid();
      if(Number(request.headers.get('Content-Length'))>1024||!request.body)return invalid();
      const stream=request.body.getReader(),decoder=new TextDecoder();
      let raw='',bytes=0;
      for(;;){
        const {done,value}=await stream.read();
        if(done)break;
        bytes+=value.byteLength;
        if(bytes>1024){await stream.cancel();return invalid();}
        raw+=decoder.decode(value,{stream:true});
      }
      let payload;
      try{payload=JSON.parse(raw+decoder.decode());}catch{return invalid();}
      if(!payload||!validWeather(payload.weather))return invalid();
      const {weather,total,lap,token}=payload,now=Date.now();
      if(url.pathname==='/sessions'){
        const id=crypto.randomUUID();
        await db.batch([
          db.prepare('DELETE FROM vajra_starts WHERE started < ?').bind(now-timeLimit),
          db.prepare('INSERT INTO vajra_starts(token,weather,started) VALUES(?,?,?)').bind(id,weather,now)
        ]);
        return reply({token:id},201);
      }
      if(typeof payload.name!=='string'||typeof token!=='string'||!/^[-0-9a-f]{36}$/.test(token))return invalid();
      const name=payload.name.normalize('NFC').trim().replace(/\s+/gu,' '),driver=name.toLowerCase();
      if(!validName(name)||!Number.isSafeInteger(total)||total<3600||total>180000||
         !Number.isSafeInteger(lap)||lap<1750||2*lap>total+1)return invalid();

      // A run is valid only if there was a start in the same weather, enough
      // wall time has passed, and this start has not previously been consumed.
      // Batch the read, conditional upsert, consumption and rank atomically.
      const eligible=' FROM vajra_starts WHERE token=? AND weather=? AND started BETWEEN ? AND ?';
      const args=[token,weather,now-timeLimit,now-total*10+2000];
      const result=await db.batch([
        db.prepare('SELECT 1 AS ok'+eligible).bind(...args),
        db.prepare('INSERT INTO vajra_best(weather,driver,name,total,lap) SELECT weather,?,?,?,?'+eligible+
          ' ON CONFLICT(weather,driver) DO UPDATE SET name=excluded.name,total=excluded.total,lap=excluded.lap WHERE excluded.total<vajra_best.total'
        ).bind(driver,name,total,lap,...args),
        db.prepare('DELETE'+eligible).bind(...args),
        db.prepare('SELECT name,total,lap,1+(SELECT COUNT(*) FROM vajra_best b WHERE b.weather=a.weather AND b.total<a.total) AS rank FROM vajra_best a WHERE weather=? AND driver=?').bind(weather,driver)
      ]);
      if(!result[0].results.length)return reply({error:'Start expired, already used or too recent.'},409);
      return reply({best:result[3].results[0]});
    } catch {
      return reply({error:'Score database unavailable. Check DB and schema.sql.'},503);
    }
  }
};

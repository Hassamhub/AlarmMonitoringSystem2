// Place at server/index.mjs.  Run: node --env-file=.env.server server/index.mjs
import express from 'express';
import sql from 'mssql';
import fs from 'node:fs';
import path from 'node:path';

const { DB_SERVER = '192.168.10.10', DB_USER, DB_PASSWORD, ADMIN_KEY, PORT = 4000 } = process.env;
// A reading older than this shows as '---'. Keep it above 2x the Kepware logging interval (1 s).
const STALE_SECONDS = Math.max(5, Math.floor(Number(process.env.STALE_SECONDS) || 10));
const audioDir = path.resolve('server/audio');
fs.mkdirSync(audioDir, { recursive: true });

let poolPromise;
const db = () =>
  (poolPromise ??= new sql.ConnectionPool({
    server: DB_SERVER, database: process.env.DB_NAME || 'CPPMonitoringSystem', user: DB_USER, password: DB_PASSWORD,
    options: { encrypt: true, trustServerCertificate: true },
  }).connect().catch((e) => { poolPromise = undefined; throw e; }));

const app = express();
app.use('/audio', express.static(audioDir));

app.get('/api/snapshot', async (_req, res) => {
  try {
    const { recordsets } = await (await db()).request().query(`
      SELECT VesselId, ZoneId, ProductName, SteamValveOpen, CoolingValveOpen FROM dbo.Vessel;
      SELECT VesselId, CppId, Value FROM dbo.LatestReading
        WHERE ReadAtUtc >= DATEADD(SECOND, -${STALE_SECONDS}, SYSUTCDATETIME());
      SELECT AlarmId, VesselId, AlarmType, ActualValue, State, TriggeredAtUtc FROM dbo.Alarm
        WHERE State IN ('active_unack','active_ack');
      SELECT ScreenNo, FileName, UpdatedAtUtc FROM dbo.ScreenAudio;
      SELECT ZoneId, OperatorName FROM dbo.ZoneSession;`);
    const [vessels, readings, alarms, audio, zones] = recordsets;
    res.set('Cache-Control', 'no-store').json({ vessels, readings, alarms, audio, zones });
  } catch (e) {
    console.error(e.message);
    res.status(503).json({ error: 'Database unavailable' });
  }
});

app.get('/api/settings', (_req, res) => res.send(`<h2>Screen alarm sounds</h2>
<p>Admin key: <input id="k" type="password"></p>
${[1, 2, 3, 4].map((n) => `<p>Screen ${n}: <input type="file" accept=".mp3,.wav,.mp4" onchange="up(${n},this.files[0])"></p>`).join('')}
<script>async function up(n,f){if(!f)return;const r=await fetch('/api/audio/'+n+'?name='+encodeURIComponent(f.name),
{method:'POST',headers:{'x-admin-key':k.value,'content-type':'application/octet-stream'},body:f});alert(r.ok?'Saved':'Failed: '+r.status)}</script>`));

app.post('/api/audio/:screen', express.raw({ type: '*/*', limit: '20mb' }), async (req, res) => {
  const screen = Number(req.params.screen);
  const ext = path.extname(String(req.query.name)).toLowerCase();
  if (!ADMIN_KEY || req.get('x-admin-key') !== ADMIN_KEY) return res.sendStatus(401);
  if (![1, 2, 3, 4].includes(screen) || !['.mp3', '.wav', '.mp4'].includes(ext) || !req.body?.length)
    return res.sendStatus(400);
  try {
    const file = `screen${screen}${ext}`;
    fs.writeFileSync(path.join(audioDir, file), req.body);
    await (await db()).request().input('n', screen).input('f', file)
      .query('UPDATE dbo.ScreenAudio SET FileName=@f, UpdatedAtUtc=SYSUTCDATETIME() WHERE ScreenNo=@n');
    res.sendStatus(200);
  } catch (e) {
    console.error(e.message);
    res.sendStatus(500);
  }
});

// Delete readings (and cleared alarms) older than 5 minutes (cleared alarms: 1 hour); see usp_Cleanup.
setInterval(async () => {
  try { await (await db()).request().execute('dbo.usp_Cleanup'); }
  catch (e) { console.error('Cleanup failed:', e.message); }
}, 30_000);

app.listen(PORT, () => console.log(`API on port ${PORT}`));

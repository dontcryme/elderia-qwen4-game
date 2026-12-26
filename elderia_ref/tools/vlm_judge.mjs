// 로컬 VLM 판정기 (llama-server / vLLM 등 OpenAI 호환 API)
//   node tools/vlm_judge.mjs check captures/latest
//   node tools/vlm_judge.mjs pair  captures/before/back.png captures/latest/back.png [refs/ref01.png]
//   node tools/vlm_judge.mjs calib calib.json     [{ "img":"bad1.png","set":"back","truth":{"spike":"yes","grid":"yes"} }]
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
const URL_ = (process.env.VLM_URL || 'http://127.0.0.1:8080/v1') + '/chat/completions', MODEL = process.env.VLM_MODEL || 'qwen4-35b-a3b', VOTES = +(process.env.VOTES || 3);
const QS = JSON.parse(fs.readFileSync(new URL('./questions.json', import.meta.url)));
const img = async (f, w = 1280) => ({ type: 'image_url', image_url: { url: 'data:image/png;base64,' + (await sharp(f).resize(w, w, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()).toString('base64') } });
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
async function ask(content, schema) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.VLM_API_KEY ? { 'x-api-key': process.env.VLM_API_KEY } : {}) }, body: JSON.stringify({ model: MODEL, temperature: .7, top_p: .8, top_k: 20, max_tokens: 1500, chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'verdict', strict: true, schema } }, messages: [{ role: 'user', content }] }) });
    if (!r.ok) throw new Error(`VLM ${r.status}: ${(await r.text()).slice(0, 300)}`);
    try { return JSON.parse((await r.json()).choices[0].message.content); } catch { /* 형식 오류면 재시도 */ }
  }
  throw new Error('VLM이 JSON을 3회 연속 잘못 반환');
}
const obj = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }), str = { type: 'string' };
export async function check(file, set) {
  const qs = QS[set], tally = Object.fromEntries(qs.map(([id]) => [id, { yes: 0, no: 0, unclear: 0, ev: [] }])), im = await img(file);
  for (let v = 0; v < VOTES; v++) {
    const list = shuffle(qs);                               // 순서 편향 제거. 기대 정답은 절대 프롬프트에 넣지 않는다
    const out = await ask([im, { type: 'text', text: `게임 스크린샷이다. 보이는 것만 근거로 답하라. 추측하지 말고, 확인할 수 없으면 unclear.\n각 질문마다 먼저 evidence에 화면의 어느 위치에 무엇이 보이는지 한 문장으로 쓰고, 그다음 answer를 정하라.\n${list.map(([id, q]) => `- ${id}: ${q}`).join('\n')}` }],
      obj(Object.fromEntries(list.map(([id]) => [id, obj({ evidence: str, answer: { type: 'string', enum: ['yes', 'no', 'unclear'] } })]))));
    for (const [id, a] of Object.entries(out)) if (tally[id]) { tally[id][a.answer]++; tally[id].ev.push(a.evidence); }
  }
  return qs.map(([id, q, expect]) => { const t = tally[id], top = ['yes', 'no', 'unclear'].sort((a, b) => t[b] - t[a])[0], sure = t[top] / VOTES; return { id, q, expect, answer: top, sure, status: top === 'unclear' || sure < .66 ? 'REVIEW' : top === expect ? 'PASS' : 'FAIL', evidence: t.ev[0] }; });
}
async function pair(a, b, ref) {
  const S = { a: 0, b: 0, tie: 0 }, why = [];
  for (const flip of [false, true, false, true]) {          // 자리 바꿔 비교: 앞 이미지 선호 편향 상쇄
    const [x, y] = flip ? [b, a] : [a, b], c = [];
    if (ref) c.push({ type: 'text', text: '기준 스타일(REF):' }, await img(ref, 896));
    c.push({ type: 'text', text: '이미지 X:' }, await img(x, 896), { type: 'text', text: '이미지 Y:' }, await img(y, 896), { type: 'text', text: `${ref ? 'REF의 화풍(선, 색면, 채도, 형태의 단순함)에 더 가까운 쪽은? 장소나 구도가 다른 것은 무시하라.' : '깔끔한 손그림풍 3D 게임으로서 완성도가 더 높은 쪽은?'} 차이를 먼저 나열한 뒤 winner를 정하라. 차이가 없으면 tie.` });
    const o = await ask(c, obj({ differences: { type: 'array', items: str, maxItems: 5 }, winner: { type: 'string', enum: ['X', 'Y', 'tie'] } }));
    S[o.winner === 'tie' ? 'tie' : (o.winner === 'X') !== flip ? 'a' : 'b']++; why.push(o.differences);
  }
  const verdict = S.b >= 3 ? 'IMPROVED' : S.a >= 3 ? 'REGRESSED' : 'INCONCLUSIVE'; console.log(JSON.stringify({ verdict, votes: S, differences: why[0] }, null, 1)); if (verdict === 'REGRESSED') process.exitCode = 1;
}
const [cmd, p1, p2, p3] = process.argv.slice(2);
if (cmd === 'check') {
  const rep = {}; for (const set of Object.keys(QS)) { const f = path.join(p1, set + '.png'); if (!fs.existsSync(f)) { console.log('MISSING', f); process.exitCode = 1; continue; } rep[set] = await check(f, set); for (const r of rep[set]) { console.log(r.status.padEnd(6), `${set}/${r.id}`.padEnd(22), `${r.answer} (${Math.round(r.sure * 100)}%)`, r.status === 'PASS' ? '' : '← ' + r.evidence); if (r.status === 'FAIL') process.exitCode = 1; } }
  fs.writeFileSync(path.join(p1, 'vlm.json'), JSON.stringify(rep, null, 1));
} else if (cmd === 'pair') await pair(p1, p2, p3);
else if (cmd === 'calib') {
  const dir = path.dirname(p1), hit = {}; for (const c of JSON.parse(fs.readFileSync(p1))) for (const r of await check(path.join(dir, c.img), c.set)) if (c.truth[r.id]) { const h = hit[r.id] ??= [0, 0]; h[1]++; if (r.answer === c.truth[r.id]) h[0]++; }
  for (const [id, [k, n]] of Object.entries(hit)) console.log(k / n >= .8 ? 'TRUST ' : 'DROP  ', id.padEnd(10), `${k}/${n}`);
} else console.log('check <dir> | pair <before> <after> [ref] | calib <calib.json>');

#!/usr/bin/env node
// film.html을 브라우저 창 없이 MP4로 굽는다.
// node render.js 장면.json --out 폴더 [--photos 사진1.jpg 사진2.jpg ...] [--full] [--stills]
//   --full   안전 구역으로 줄이지 않고 원래 크기로 (앱에 올리지 않을 영상)
//   --stills 그림만 뽑고 MP4는 굽지 않는다 (글자 확인용, 몇 초면 끝난다)
const fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const die = (m) => { console.error(m); process.exit(1); };
const o = { photos: [] };
for (let a = process.argv.slice(2), i = 0; i < a.length; i++) {
  if (a[i] === '--out') o.out = a[++i];
  else if (a[i] === '--photos') while (a[i + 1] && !a[i + 1].startsWith('--')) o.photos.push(a[++i]);
  else if (a[i] === '--full') o.full = true;
  else if (a[i] === '--stills') o.stills = true;
  else if (a[i].startsWith('--')) die(`모르는 옵션: ${a[i]}`);
  else o.film = a[i];
}
if (!o.film || !o.out) die('쓰는 법: node render.js 장면.json --out 폴더 [--photos 사진...] [--full] [--stills]');

// 굽기 전에 장면표부터 검사한다
const film = JSON.parse(fs.readFileSync(o.film, 'utf8')), need = {
  사진: ['큰말'], 숫자: ['수'], 비교: ['칸'], 목록: ['큰말', '줄'], 끝: ['큰말'],
};
for (const k of ['바탕', '글자', '강조']) if (!/^#[0-9a-f]{6}$/i.test(film[k] || '')) die(`${k} 색은 #17110c 꼴 여섯 자리로 적는다`);
if (!film.장면?.length) die('장면이 없다');
film.장면.forEach((s, i) => {
  const at = `장면 ${i + 1}`;
  if (!need[s.꼴]) die(`${at}: 꼴은 ${Object.keys(need).join(', ')} 가운데 하나`);
  if (!(s.초 > 0)) die(`${at}: 초가 없다`);
  for (const k of need[s.꼴]) if (s[k] == null || s[k] === '' || s[k].length === 0) die(`${at}: ${k}이(가) 비었다`);
  if (s.꼴 === '사진' && o.photos.length && !((s.사진 || 0) < o.photos.length)) die(`${at}: 사진 번호 ${s.사진}이 없다 (0부터)`);
  const warn = (m) => console.log(`살펴보기  ${at}: ${m}`);
  if (i && film.장면[i - 1].꼴 === s.꼴) warn('앞 장면과 꼴이 같다');
  if (s.꼴 === '사진' && !o.photos.length) warn('사진이 없어 글자만 나온다');
  if (s.꼴 === '비교' && s.칸.length > 3) warn('비교는 세 칸까지');
  if (s.꼴 === '목록' && s.줄.length > 5) warn('목록은 다섯 줄까지');
  if (/[.。]$/.test((s.큰말 || '').trim()) || /[.。]$/.test((s.작은말 || '').trim())) warn('화면 글자 끝의 마침표를 뺀다');
});

// 첫 장면의 글은 0.6초 먼저 시작해 첫 프레임부터 읽히게 한다 (원본은 첫 프레임이 비어 있다)
const HOOK = `<script>
let 지금 = S[0]; const 원글 = text;
for (const k of Object.keys(꼴)) { const f = 꼴[k]; 꼴[k] = (s, ...a) => { 지금 = s; f(s, ...a); }; }
text = (t, y, w, size, col, at, ...r) => 원글(t, y, w, size, col, at + (지금 === S[0] ? .6 : 0), ...r);
</script>`;

// 앱 버튼에 가리지 않게 글과 그림만 x 180~780, y 288~1248 안으로 줄인다. 바탕과 사진은 꽉 찬 채로 둔다.
// 화면이 2% 안팎 다가오므로 그만큼 여유를 뒀다. 글이 위로 올라온 만큼 사진의 그늘도 위로 늘린다
const SAFE = `<script>
const 내림 = { 사진: 200, 숫자: 100, 비교: 118, 목록: 92, 끝: 190 };
const 줄임 = () => g.transform(.654, 0, 0, .654, 128, 내림[지금.꼴]), 원바탕 = back, 원사진 = photo;
back = (...a) => { 원바탕(...a); 줄임(); };
photo = (...a) => { if (!원사진(...a)) return false; const v = g.createLinearGradient(0, 620, 0, 1160); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000000a0'); g.fillStyle = v; g.fillRect(0, 0, W, H); 줄임(); return true; };
</script>`;

(async () => {
  fs.mkdirSync(o.out, { recursive: true });
  const P = (n) => path.join(path.resolve(o.out), n);
  let html = fs.readFileSync(path.join(__dirname, '..', 'film.html'), 'utf8');
  const block = /const FILM = \{[\s\S]*?\n\};/;
  if (!block.test(html)) die('film.html에서 FILM 칸을 찾지 못했다');
  html = html.replace(block, () => `const FILM = ${JSON.stringify(film, null, 2).replace(/</g, '\\u003c')};`);
  html = html.replace('</body></html>', () => HOOK + (o.full ? '' : SAFE) + '</body></html>');
  fs.writeFileSync(P('film.html'), html);

  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    p.on('pageerror', (e) => die('화면 오류: ' + e.message));
    // 사진은 찍은 방향대로 세우고 긴 쪽 2000px로 줄여 photos.js에 담는다
    const pics = [];
    for (const f of o.photos) {
      const u = await p.evaluate(async (b64) => {
        try {
          const im = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
          const k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
          return { w: im.width, h: im.height, u: c.toDataURL('image/jpeg', .92) };
        } catch { return null; }
      }, fs.readFileSync(f).toString('base64'));
      if (!u) die(`못 읽는 사진: ${f} (아이폰 HEIC는 JPG로 바꾼다)`);
      if (u.w > u.h) console.log(`살펴보기  ${path.basename(f)}: 가로 사진이라 가운데만 남는다`);
      if (Math.max(1080 / u.w, 1920 / u.h) > 1.2) console.log(`살펴보기  ${path.basename(f)}: ${u.w}x${u.h}이라 늘리면 흐리다`);
      pics.push(u.u);
    }
    fs.writeFileSync(P('photos.js'), `window.PHOTOS = ${JSON.stringify(pics)};`);

    await p.goto('file://' + encodeURI(P('film.html')));
    await p.evaluate(() => window.ready);
    if (!(await p.evaluate(() => [...document.fonts].some((f) => f.status === 'loaded')))) console.log('살펴보기  Pretendard를 내려받지 못해 컴퓨터에 깔린 글꼴로 그렸다');

    // 장면마다 글자가 다 나온 순간과 넘어가는 순간을 그림으로 남긴다
    const at = await p.evaluate(() => S.flatMap((s, i) => [시작[i] + (i ? .15 : 0), 시작[i] + s.초 * .85]));
    for (const [i, t] of at.entries()) {
      const u = await p.evaluate((t) => { draw(t); return cv.toDataURL('image/jpeg', .9); }, t);
      fs.writeFileSync(P(`장면${(i >> 1) + 1}_${i % 2 ? '다나옴' : '들어옴'}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
    }
    console.log(`그림 ${at.length}장: ${P('')}`);
    if (o.stills) return;

    const size = 1 << 22, pull = async (name) => { // 큰 파일은 나눠서 꺼낸다
      const fd = fs.openSync(P(name), 'w'), n = await p.evaluate(() => window.out.size);
      for (let i = 0; i < n; i += size) fs.writeSync(fd, Buffer.from(await p.evaluate(([i, e]) => new Promise((r) => {
        const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(window.out.slice(i, e));
      }), [i, i + size]), 'base64'));
      fs.closeSync(fd);
    };
    await p.evaluate(async () => { window.out = await make(() => {}); });
    await pull('.v.mp4');
    await p.evaluate(async () => { // 소리는 32비트 WAV로 꺼내 ffmpeg에서 음량을 맞춘다
      const a = await sound(), n = a.length, d = new Float32Array(n * 2), L = a.getChannelData(0), R = a.getChannelData(1);
      for (let i = 0; i < n; i++) { d[i * 2] = L[i]; d[i * 2 + 1] = R[i]; }
      window.out = new Blob([d]);
    });
    await pull('.a.raw');
    const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }), raw = ['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', P('.a.raw')];
    const meter = (input) => { const e = spawnSync('ffmpeg', ['-hide_banner', ...input, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1)); };
    const gain = -14 - meter(raw).input_i;
    ff('-i', P('.v.mp4'), ...raw, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:level=false`, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', P('영상.mp4'));
    ff('-i', P('.v.mp4'), '-map', '0:v', '-c', 'copy', '-movflags', '+faststart', P('영상_소리없음.mp4'));
    fs.rmSync(P('.v.mp4')); fs.rmSync(P('.a.raw'));

    const m = meter(['-i', P('영상.mp4')]), q = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_frames,bit_rate:format=duration', '-of', 'json', P('영상.mp4')], { encoding: 'utf8' })), v = q.streams[0];
    console.log(`영상.mp4  ${v.width}x${v.height} ${v.r_frame_rate} ${v.nb_read_frames}장 ${(+q.format.duration).toFixed(2)}초 ${(v.bit_rate / 1e6).toFixed(1)}Mbps  소리 ${m.input_i} LUFS, 최대 ${m.input_tp} dBTP`);
  } finally { await b.close(); }
})().catch((e) => die(e.stack || String(e)));

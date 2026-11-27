/* Custodio · io.js — importar (PDF, DOCX, PPTX, DOC, TXT) e exportar PDF, sem bibliotecas externas. */
(function (G) {
  const CU = G.CU = G.CU || {};

  // ---------- descompressão (zlib / deflate cru) com o DecompressionStream do navegador
  async function inflate(bytes, raw) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não descompacta arquivos (sem DecompressionStream).');
    const run = async (data, fmt) => {
      const ds = new DecompressionStream(fmt);
      const w = ds.writable.getWriter();
      w.write(data).catch(() => {}); w.close().catch(() => {});
      const r = ds.readable.getReader(); const parts = []; let n = 0;
      try { for (;;) { const { value, done } = await r.read(); if (done) break; parts.push(value); n += value.length; } }
      catch (e) { if (!n) throw e; }
      const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
    };
    if (raw) return run(bytes, 'deflate-raw');
    try { return await run(bytes, 'deflate'); } catch (e) { return run(bytes.subarray(2), 'deflate-raw'); }
  }
  const latin1 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return s; };
  const toBytes = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };

  // ---------- Windows-1252 (WinAnsi)
  const W1252 = { 128: 8364, 130: 8218, 131: 402, 132: 8222, 133: 8230, 134: 8224, 135: 8225, 136: 710, 137: 8240, 138: 352, 139: 8249, 140: 338, 142: 381, 145: 8216, 146: 8217, 147: 8220, 148: 8221, 149: 8226, 150: 8211, 151: 8212, 152: 732, 153: 8482, 154: 353, 155: 8250, 156: 339, 158: 382, 159: 376 };
  const fromWin = (b) => String.fromCharCode(W1252[b] || b);
  const GLYPH = { space: ' ', exclam: '!', quotedbl: '"', numbersign: '#', dollar: '$', percent: '%', ampersand: '&', quotesingle: "'", parenleft: '(', parenright: ')', asterisk: '*', plus: '+', comma: ',', hyphen: '-', period: '.', slash: '/', colon: ':', semicolon: ';', less: '<', equal: '=', greater: '>', question: '?', at: '@', bracketleft: '[', backslash: '\\', bracketright: ']', underscore: '_', braceleft: '{', bar: '|', braceright: '}', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', bullet: '•', endash: '–', emdash: '—', quoteleft: '‘', quoteright: '’', quotedblleft: '“', quotedblright: '”', ellipsis: '…', degree: '°', ordfeminine: 'ª', ordmasculine: 'º', multiply: '×', divide: '÷', minus: '−', nbspace: ' ', section: '§', copyright: '©', registered: '®', Euro: '€' };
  const ACC = { grave: '\u0300', acute: '\u0301', circumflex: '\u0302', tilde: '\u0303', dieresis: '\u0308', cedilla: '\u0327', ring: '\u030a' };
  function glyphChar(n) {
    if (GLYPH[n]) return GLYPH[n];
    if (/^[A-Za-z]$/.test(n)) return n;
    let m = /^uni([0-9A-Fa-f]{4})/.exec(n); if (m) return String.fromCharCode(parseInt(m[1], 16));
    m = /^([A-Za-z])(grave|acute|circumflex|tilde|dieresis|cedilla|ring)$/.exec(n); if (m) return (m[1] + ACC[m[2]]).normalize('NFC');
    return '';
  }

  // ---------- leitor de objetos PDF
  function parseObj(s, i) {
    const ws = () => { for (;;) { while (i < s.length && /[\s\0]/.test(s[i])) i++; if (s[i] === '%') { while (i < s.length && s[i] !== '\n' && s[i] !== '\r') i++; } else break; } };
    const val = () => {
      ws(); const c = s[i];
      if (c === '<' && s[i + 1] === '<') { i += 2; const d = {}; for (;;) { ws(); if (s[i] === '>' && s[i + 1] === '>') { i += 2; return d; } if (i >= s.length) return d; const k = val(); const v = val(); if (k && k.n !== undefined) d[k.n] = v; } }
      if (c === '[') { i++; const a = []; for (;;) { ws(); if (s[i] === ']') { i++; return a; } if (i >= s.length) return a; a.push(val()); } }
      if (c === '(') { i++; let depth = 1, out = ''; while (i < s.length) { const ch = s[i++]; if (ch === '\\') { const nx = s[i++]; const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }; if (map[nx] !== undefined) out += map[nx]; else if (/[0-7]/.test(nx)) { let o = nx; while (o.length < 3 && /[0-7]/.test(s[i])) o += s[i++]; out += String.fromCharCode(parseInt(o, 8) & 255); } else if (nx === '\r') { if (s[i] === '\n') i++; } else if (nx !== '\n') out += nx; } else if (ch === '(') { depth++; out += ch; } else if (ch === ')') { if (--depth === 0) break; out += ch; } else out += ch; } return { s: out }; }
      if (c === '<') { i++; let h = ''; while (i < s.length && s[i] !== '>') h += s[i++]; i++; h = h.replace(/\s/g, ''); if (h.length % 2) h += '0'; let out = ''; for (let k = 0; k < h.length; k += 2) out += String.fromCharCode(parseInt(h.substr(k, 2), 16)); return { s: out, hex: true }; }
      if (c === '/') { i++; let n = ''; while (i < s.length && !/[\s\/\[\]<>\(\)\{\}%]/.test(s[i])) n += s[i++]; return { n: n.replace(/#([0-9a-fA-F]{2})/g, (_, x) => String.fromCharCode(parseInt(x, 16))) }; }
      let tok = ''; while (i < s.length && !/[\s\/\[\]<>\(\)\{\}%]/.test(s[i])) tok += s[i++];
      if (/^[+\-]?(\d+\.?\d*|\.\d+)$/.test(tok)) {
        const save = i; const m = /^\s+(\d+)\s+R(?![A-Za-z])/.exec(s.substr(i, 24));
        if (m && /^\d+$/.test(tok)) { i += m[0].length; return { r: +tok }; }
        i = save; return +tok;
      }
      if (tok === 'true') return true; if (tok === 'false') return false; if (tok === 'null') return null;
      if (!tok) { i++; return null; } return { op: tok };
    };
    const v = val(); return [v, i];
  }

  async function pdfText(u8) {
    const s = latin1(u8);
    if (!/^%PDF/.test(s.slice(0, 1024).trimStart())) throw new Error('Arquivo não parece ser PDF.');
    if (/\/Encrypt\s/.test(s)) throw new Error('PDF protegido (criptografado): não consigo ler o texto. Salve uma cópia sem proteção ou cole o texto.');
    const objs = new Map();
    const re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) {
      const num = +m[1]; let [v, j] = parseObj(s, m.index + m[0].length);
      const rest = s.substr(j, 20); const sm = /^\s*stream\r?\n/.exec(rest);
      let stream = null;
      if (sm && v && typeof v === 'object') {
        const st = j + sm[0].length; let len = typeof v.Length === 'number' ? v.Length : -1;
        let end = len >= 0 && s.substr(st + len, 30).includes('endstream') ? st + len : s.indexOf('endstream', st);
        if (end < 0) end = s.length; stream = u8.subarray(st, end); re.lastIndex = end;
      }
      objs.set(num, { v, stream });
    }
    const get = (x) => { let k = 0; while (x && x.r !== undefined && k++ < 20) { const o = objs.get(x.r); x = o ? o.v : null; } return x; };
    const rawOf = (x) => (x && x.r !== undefined ? objs.get(x.r) : null);
    async function decode(o) {
      if (!o || !o.stream) return null;
      let f = get(o.v.Filter); if (f && !Array.isArray(f)) f = [f]; f = (f || []).map((x) => x.n);
      let data = o.stream;
      for (const fl of f) { if (fl === 'FlateDecode' || fl === 'Fl') data = await inflate(data); else return null; }
      return data;
    }
    // fluxos de objetos (PDF 1.5+)
    for (const [, o] of [...objs]) {
      if (o.v && o.v.Type && o.v.Type.n === 'ObjStm') {
        try {
          const d = latin1(await decode(o)); const n = o.v.N, first = o.v.First;
          const head = d.slice(0, first).trim().split(/\s+/).map(Number);
          for (let k = 0; k < n; k++) { const on = head[2 * k], off = head[2 * k + 1]; if (!objs.has(on)) objs.set(on, { v: parseObj(d, first + off)[0], stream: null }); }
        } catch (e) { /* ignora fluxo ilegível */ }
      }
    }
    // raiz e páginas
    let root = null; const tr = /trailer\s*(<<)/g; let t;
    while ((t = tr.exec(s))) { const d = parseObj(s, t.index + 7)[0]; if (d && d.Root) root = get(d.Root); }
    if (!root) for (const [, o] of objs) if (o.v && o.v.Type && (o.v.Type.n === 'XRef') && o.v.Root) root = get(o.v.Root);
    if (!root) for (const [, o] of objs) if (o.v && o.v.Type && o.v.Type.n === 'Catalog') root = o.v;
    const pages = [];
    const walk = (node, res, depth) => { node = get(node); if (!node || depth > 40) return; const r = node.Resources ? get(node.Resources) : res; if (node.Kids) get(node.Kids).forEach((k) => walk(k, r, depth + 1)); else pages.push({ node, res: r }); };
    if (root && root.Pages) walk(root.Pages, null, 0);
    if (!pages.length) for (const [, o] of objs) if (o.v && o.v.Type && o.v.Type.n === 'Page') pages.push({ node: o.v, res: get(o.v.Resources) });
    // fontes
    const fontCache = new Map();
    async function fontDec(ref) {
      const key = ref && ref.r !== undefined ? ref.r : JSON.stringify(ref);
      if (fontCache.has(key)) return fontCache.get(key);
      const f = get(ref) || {}; let map = null, two = false;
      const tu = rawOf(f.ToUnicode);
      if (tu) {
        try {
          const cm = latin1(await decode(tu)); map = new Map();
          const csr = /begincodespacerange([\s\S]*?)endcodespacerange/.exec(cm); if (csr && /<[0-9a-fA-F]{4}>/.test(csr[1])) two = true;
          const hx = (h) => { let o = ''; h = h.replace(/[<>\s]/g, ''); for (let k = 0; k + 3 < h.length; k += 4) o += String.fromCharCode(parseInt(h.substr(k, 4), 16)); return o; };
          for (const b of cm.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const p of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) map.set(parseInt(p[1], 16), hx(p[2]));
          for (const b of cm.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const p of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)) {
            const lo = parseInt(p[1], 16), hi = parseInt(p[2], 16);
            if (p[3][0] === '[') { const arr = [...p[3].matchAll(/<([0-9a-fA-F]*)>/g)]; for (let c = lo; c <= hi && c - lo < arr.length; c++) map.set(c, hx(arr[c - lo][1])); }
            else { const base = p[3].replace(/[<>]/g, ''); const head = base.slice(0, -4), last = parseInt(base.slice(-4), 16); for (let c = lo; c <= hi && c - lo < 65536; c++) map.set(c, hx(head + (last + c - lo).toString(16).padStart(4, '0'))); }
          }
        } catch (e) { map = null; }
      }
      const sub = f.Subtype && f.Subtype.n; if (sub === 'Type0') two = true;
      let diff = null; const enc = get(f.Encoding);
      if (enc && enc.Differences) { diff = {}; let c = 0; for (const x of get(enc.Differences)) { if (typeof x === 'number') c = x; else if (x && x.n) { diff[c++] = glyphChar(x.n); } } }
      // larguras dos glifos (para saber onde o texto termina)
      let wfn = () => 500;
      try {
        if (two) { const df = get((get(f.DescendantFonts) || [])[0]) || {}; const dw = typeof df.DW === 'number' ? df.DW : 1000; const W = get(df.W) || []; const wm = new Map();
          for (let k = 0; k < W.length;) { const a = W[k], b = get(W[k + 1]); if (Array.isArray(b)) { b.forEach((w, q) => wm.set(a + q, w)); k += 2; } else { for (let c = a; c <= b; c++) wm.set(c, W[k + 2]); k += 3; } }
          wfn = (c) => (wm.has(c) ? wm.get(c) : dw); }
        else if (Array.isArray(get(f.Widths))) { const ws = get(f.Widths), fc = f.FirstChar || 0; wfn = (c) => (ws[c - fc] != null ? ws[c - fc] : 500); }
      } catch (e) { /* larguras padrão */ }
      const dec = (str) => {
        let out = '', adv = 0;
        if (two) { for (let k = 0; k + 1 < str.length; k += 2) { const c = (str.charCodeAt(k) << 8) | str.charCodeAt(k + 1); out += map && map.has(c) ? map.get(c) : ''; adv += wfn(c); } dec.adv = adv; return out; }
        for (let k = 0; k < str.length; k++) { const c = str.charCodeAt(k); out += map && map.has(c) ? map.get(c) : diff && diff[c] !== undefined ? diff[c] : fromWin(c); adv += wfn(c); }
        dec.adv = adv; return out;
      };
      fontCache.set(key, dec); return dec;
    }
    // texto de cada página
    const out = [];
    for (const pg of pages) {
      const fonts = {}; const fd = pg.res && get(pg.res.Font);
      if (fd) for (const k of Object.keys(fd)) fonts[k] = fd[k];
      let cont = pg.node.Contents; cont = Array.isArray(get(cont)) && !(cont && cont.r !== undefined && objs.get(cont.r).stream) ? get(cont) : [cont];
      let cs = '';
      for (const c of cont) { const o = rawOf(c); if (o) { const d = await decode(o); if (d) cs += latin1(d) + '\n'; } }
      out.push(await runContent(cs, fonts, fontDec));
    }
    const text = out.join('\n\f\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return { text, pages: pages.length };
  }

  async function runContent(cs, fonts, fontDec) {
    let i = 0, dec = null; const stack = []; let out = '';
    let fs = 10, sc = 1, lx = 0, ly = 0, x = 0, y = 0, endX = null, lastY = null;
    const show = (str) => {
      const t = dec ? dec(str) : str; const adv = dec && dec.adv != null ? dec.adv : t.length * 500;
      if (lastY !== null && Math.abs(y - lastY) > fs * sc * 0.5) { if (out && !out.endsWith('\n')) out += '\n'; }
      else if (endX !== null && x - endX > fs * sc * 0.18 && out && !/\s$/.test(out)) out += ' ';
      out += t; x += adv / 1000 * fs * sc; endX = x; lastY = y;
    };
    while (i < cs.length) {
      const [v, j] = parseObj(cs, i); if (j <= i) { i++; continue; } i = j;
      if (v && v.op) {
        const op = v.op, A = stack;
        if (op === 'BI') { const e = cs.indexOf('EI', i); i = e < 0 ? cs.length : e + 2; stack.length = 0; continue; }
        if (op === 'Tf') { const fn = A[0] && A[0].n; fs = typeof A[1] === 'number' ? Math.abs(A[1]) || 10 : 10; dec = fonts[fn] ? await fontDec(fonts[fn]) : null; }
        else if (op === 'Tm') { sc = Math.hypot(A[0] || 1, A[1] || 0) || 1; lx = x = A[4] || 0; ly = y = A[5] || 0; }
        else if (op === 'Td' || op === 'TD') { lx += (A[0] || 0) * sc; ly += (A[1] || 0) * sc; x = lx; y = ly; }
        else if (op === 'T*') { ly -= fs * sc * 1.2; x = lx; y = ly; }
        else if (op === 'BT') { lx = x = 0; ly = y = 0; sc = 1; }
        else if (op === 'Tj') { const st = A[0]; if (st && st.s !== undefined) show(st.s); }
        else if (op === "'" || op === '"') { ly -= fs * sc * 1.2; x = lx; y = ly; const st = A[A.length - 1]; if (st && st.s !== undefined) show(st.s); }
        else if (op === 'TJ') { for (const e of A[0] || []) { if (e && e.s !== undefined) show(e.s); else if (typeof e === 'number') { x -= e / 1000 * fs * sc; } } }
        stack.length = 0;
      } else stack.push(v);
    }
    return out;
  }

  // ---------- ZIP (DOCX, PPTX)
  async function unzip(u8, want) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = -1;
    for (let k = u8.length - 22; k >= Math.max(0, u8.length - 70000); k--) if (dv.getUint32(k, true) === 0x06054b50) { e = k; break; }
    if (e < 0) throw new Error('Arquivo compactado inválido.');
    let p = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true); const files = {};
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (!want(name)) continue;
      const ln = dv.getUint16(off + 26, true), lx = dv.getUint16(off + 28, true), st = off + 30 + ln + lx;
      const raw = u8.subarray(st, st + csz);
      files[name] = new TextDecoder().decode(meth === 8 ? await inflate(raw, true) : raw);
    }
    return files;
  }
  const xmlDec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, '&');
  async function docxText(u8) {
    const f = await unzip(u8, (n) => n === 'word/document.xml');
    const x = f['word/document.xml']; if (!x) throw new Error('DOCX sem word/document.xml.');
    const body = x.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<\/w:tc>/g, ' | ').replace(/<\/w:tr>/g, '\n')
      .replace(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, (_, t) => '\u0001' + t + '\u0002').replace(/<[^>]+>/g, '');
    const txt = body.replace(/\u0001|\u0002/g, '');
    return { text: xmlDec(txt).replace(/\n \| /g, ' | ').replace(/ \| \n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), pages: null };
  }
  async function pptxText(u8) {
    const f = await unzip(u8, (n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    const ks = Object.keys(f).sort((a, b) => +a.match(/(\d+)\.xml/)[1] - +b.match(/(\d+)\.xml/)[1]);
    const text = ks.map((k, i) => 'Slide ' + (i + 1) + '\n' + xmlDec(f[k].replace(/<\/a:p>/g, '\n').replace(/<a:t>([^<]*)<\/a:t>/g, '$1').replace(/<[^>]+>/g, ''))).join('\n\n');
    return { text: text.replace(/\n{3,}/g, '\n\n').trim(), pages: ks.length };
  }
  function docText(u8) { // .doc (Word 97-2003): extração aproximada
    let best = '';
    let cur = ''; for (let k = 0; k + 1 < u8.length; k += 2) { const c = u8[k] | (u8[k + 1] << 8); if ((c >= 32 && c < 0xd800) || c === 10 || c === 13 || c === 9) cur += String.fromCharCode(c === 13 ? 10 : c); else { if (cur.length > 40 && /[a-zà-ú]{3}/i.test(cur)) best += cur + '\n'; cur = ''; } }
    let alt = ''; cur = ''; for (let k = 0; k < u8.length; k++) { const c = u8[k]; if ((c >= 32 && c < 127) || c >= 160 || c === 13 || c === 10 || c === 9) cur += c === 13 ? '\n' : fromWin(c); else { if (cur.length > 40 && /[a-zà-ú]{3} [a-zà-ú]{2}/i.test(cur)) alt += cur + '\n'; cur = ''; } }
    const score = (t) => (t.match(/[a-záéíóúãõç]{3,}/gi) || []).length;
    return { text: (score(best) >= score(alt) ? best : alt).replace(/\n{3,}/g, '\n\n').trim(), pages: null, aprox: true };
  }
  CU.extract = async function (file) {
    const name = (file.name || '').toLowerCase(); const u8 = new Uint8Array(await file.arrayBuffer());
    if (name.endsWith('.pdf') || latin1(u8.subarray(0, 5)) === '%PDF-') return Object.assign(await pdfText(u8), { formato: 'pdf' });
    if (name.endsWith('.docx')) return Object.assign(await docxText(u8), { formato: 'docx' });
    if (name.endsWith('.pptx')) return Object.assign(await pptxText(u8), { formato: 'pptx' });
    if (name.endsWith('.doc')) return Object.assign(docText(u8), { formato: 'doc' });
    return { text: new TextDecoder().decode(u8), pages: null, formato: 'texto' };
  };
  CU._io = { pdfText, docxText, pptxText, docText, inflate };

  // ---------- gerador de PDF (A4, Helvetica/Courier padrão, WinAnsi)
  const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const HB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const REV = {}; for (const k in W1252) REV[W1252[k]] = +k;
  const SUB = { '−': '-', '→': '->', '←': '<-', '≈': '~', '≠': '<>', '≤': '<=', '≥': '>=', 'Σ': 'Soma ', 'Δ': 'Delta ', '∑': 'Soma ', '✓': 'v', '✗': 'x', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ', '′': "'", '″': '"' };
  function enc(str) { // texto -> bytes WinAnsi (string latin1)
    let o = '';
    for (const ch of String(str).normalize('NFC')) {
      const c = ch.codePointAt(0);
      if (c < 128 || (c >= 160 && c < 256)) { o += ch; continue; }
      if (REV[c]) { o += String.fromCharCode(REV[c]); continue; }
      if (SUB[ch]) { o += SUB[ch]; continue; }
      const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      o += base && base.charCodeAt(0) < 256 ? base : (/[\u0300-\u036f]/.test(ch) ? '' : '?');
    }
    return o;
  }
  const width = (s, bold, size) => { let w = 0; for (let k = 0; k < s.length; k++) { const c = s.charCodeAt(k); let base = c; if (c >= 192) { const ch = String.fromCharCode(c).normalize('NFD')[0]; base = ch.charCodeAt(0); } const t = bold ? HB : HW; w += base >= 32 && base <= 126 ? t[base - 32] : c === 149 ? 350 : c === 151 || c === 133 ? 1000 : 556; } return w * size / 1000; };
  const pesc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[\x80-\xff]/g, (c) => '\\' + c.charCodeAt(0).toString(8).padStart(3, '0'));
  function wrap(text, maxW, bold, size) {
    const lines = []; for (const para of enc(text).split('\n')) {
      const words = para.split(/ +/); let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (width(t, bold, size) <= maxW || !cur) { cur = t; while (width(cur, bold, size) > maxW && cur.length > 1) { let k = cur.length; while (k > 1 && width(cur.slice(0, k), bold, size) > maxW) k--; lines.push(cur.slice(0, k)); cur = cur.slice(k); } } else { lines.push(cur); cur = w; } }
      lines.push(cur);
    }
    return lines;
  }
  class PDF {
    constructor(title) { this.W = 595.28; this.H = 841.89; this.M = 50; this.pages = []; this.title = title || 'Custodio'; this.newPage(); }
    newPage() { this.c = []; this.pages.push(this.c); this.y = this.H - 78; const blue = '0.039 0.239 0.569'; this.c.push(`${blue} rg 0 ${this.H - 46} ${this.W} 46 re f`, `1 1 1 rg BT /F2 13 Tf ${this.M} ${this.H - 29} Td (Custodio) Tj ET`, `BT /F1 9 Tf ${this.M + 70} ${this.H - 29} Td (${pesc(enc(this.title).slice(0, 90))}) Tj ET`, '0 0 0 rg'); }
    need(h) { if (this.y - h < 60) this.newPage(); }
    text(s, { size = 10.5, bold = false, color = '0.06 0.13 0.22', indent = 0, gap = 4, lh = 1.35, mono = false } = {}) {
      const maxW = this.W - 2 * this.M - indent; const lines = wrap(s, maxW, bold, size);
      for (const l of lines) { this.need(size * lh); this.c.push(`${color} rg BT /${mono ? 'F3' : bold ? 'F2' : 'F1'} ${size} Tf ${this.M + indent} ${this.y - size} Td (${pesc(l)}) Tj ET`); this.y -= size * lh; }
      this.y -= gap;
    }
    h1(s) { this.y -= 4; this.text(s, { size: 16, bold: true, color: '0.039 0.239 0.569', gap: 6 }); }
    h2(s) { this.y -= 6; this.need(40); this.text(s, { size: 12.5, bold: true, color: '0.039 0.239 0.569', gap: 4 }); }
    small(s) { this.text(s, { size: 8.5, color: '0.34 0.4 0.49' }); }
    box(label, s, tone) {
      const maxW = this.W - 2 * this.M - 20; const lines = wrap((label ? label + ': ' : '') + s, maxW, false, 10); const h = lines.length * 13.5 + 12;
      if (this.y - h < 60) this.newPage(); const top = this.y;
      this.c.push(`${tone === 'note' ? '0.95 0.96 0.97' : '0.91 0.95 0.99'} rg ${this.M} ${top - h} ${this.W - 2 * this.M} ${h} re f`, `${tone === 'note' ? '0.5 0.58 0.66' : '0.039 0.239 0.569'} rg ${this.M} ${top - h} 3 ${h} re f`);
      let yy = top - 6; for (const l of lines) { this.c.push(`0.06 0.13 0.22 rg BT /F1 10 Tf ${this.M + 12} ${yy - 10} Td (${pesc(l)}) Tj ET`); yy -= 13.5; }
      this.y = top - h - 8;
    }
    eq(s) { const lines = wrap(s, this.W - 2 * this.M - 20, false, 9.5); const h = lines.length * 13 + 10; if (this.y - h < 60) this.newPage(); const top = this.y; this.c.push(`0.94 0.96 0.98 rg ${this.M} ${top - h} ${this.W - 2 * this.M} ${h} re f`); let yy = top - 5; for (const l of lines) { this.c.push(`0.06 0.13 0.22 rg BT /F3 9.5 Tf ${this.M + 10} ${yy - 9.5} Td (${pesc(l)}) Tj ET`); yy -= 13; } this.y = top - h - 8; }
    table(head, rows, caption) {
      if (caption) this.text(caption, { size: 10, bold: true, gap: 2 });
      const size = 8.5, all = [head, ...rows].map((r) => r.map((c) => enc(c == null ? '' : c)));
      const n = head.length, avail = this.W - 2 * this.M;
      let ws = Array.from({ length: n }, (_, k) => Math.max(...all.map((r) => width(r[k] || '', k === 0, size))) + 8);
      const tot = ws.reduce((a, b) => a + b, 0); if (tot > avail) { const fixed = ws.map((w) => Math.min(w, avail / n)); const extra = avail - fixed.reduce((a, b) => a + b, 0); const over = ws.map((w, k) => w - fixed[k]); const so = over.reduce((a, b) => a + b, 0) || 1; ws = fixed.map((f, k) => f + extra * over[k] / so); } else ws = ws.map((w) => w * avail / tot);
      const drawRow = (r, hd) => {
        const cells = r.map((c, k) => wrap(c, ws[k] - 6, hd, size)); const h = Math.max(...cells.map((x) => x.length)) * 11 + 6;
        if (this.y - h < 60) { this.newPage(); if (!hd) drawRow(all[0], true); }
        const top = this.y; if (hd) this.c.push(`0.91 0.95 0.99 rg ${this.M} ${top - h} ${avail} ${h} re f`);
        let x = this.M; cells.forEach((ls, k) => { const isN = (c) => k > 0 && /^[\(\-−]?[\$R]*\s?[\d\.,]+\)?\s?(%|[FD])?$/.test(String(c || '').trim()); const num = hd ? all.length > 1 && isN(all[1][k]) : isN(r[k]); ls.forEach((l, li) => { const tx = num ? x + ws[k] - 3 - width(l, hd, size) : x + 3; this.c.push(`0.06 0.13 0.22 rg BT /${hd ? 'F2' : 'F1'} ${size} Tf ${tx.toFixed(2)} ${(top - 9 - li * 11).toFixed(2)} Td (${pesc(l)}) Tj ET`); }); x += ws[k]; });
        this.c.push(`0.8 0.85 0.9 RG 0.5 w ${this.M} ${top - h} m ${this.M + avail} ${top - h} l S`); this.y = top - h;
      };
      this.need(30); drawRow(all[0], true); all.slice(1).forEach((r) => drawRow(r, false)); this.y -= 8;
    }
    bytes() {
      const N = this.pages.length; const objs = [];
      objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
      const kids = this.pages.map((_, k) => `${6 + 2 * k} 0 R`).join(' ');
      objs[2] = `<< /Type /Pages /Kids [${kids}] /Count ${N} >>`;
      objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
      objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
      objs[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>';
      this.pages.forEach((c, k) => {
        const foot = `0.34 0.4 0.49 rg BT /F1 8 Tf ${this.M} 30 Td (${pesc(enc('Custodio · PPAC-PROF/UFC · Controle e Gestão de Custos · gerado em ' + new Date().toLocaleDateString('pt-BR')))}) Tj ET BT /F1 8 Tf ${this.W - this.M - 40} 30 Td (${k + 1} / ${N}) Tj ET`;
        const body = c.join('\n') + '\n' + foot;
        objs[6 + 2 * k] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${7 + 2 * k} 0 R >>`;
        objs[7 + 2 * k] = `<< /Length ${body.length} >>\nstream\n${body}\nendstream`;
      });
      let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const offs = [];
      for (let k = 1; k < objs.length; k++) { offs[k] = out.length; out += `${k} 0 obj\n${objs[k]}\nendobj\n`; }
      const xref = out.length; out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
      out += `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info << /Title (${pesc(enc(this.title).replace(/[\x96\x97]/g, '-').replace(/[\x80-\xff]/g, (c) => String.fromCharCode(c.charCodeAt(0)).normalize('NFD')[0].replace(/[^\x20-\x7e]/, '')))}) /Producer (Custodio) >> >>\nstartxref\n${xref}\n%%EOF`;
      return toBytes(out);
    }
  }
  CU.PDF = PDF;
})(typeof window !== 'undefined' ? window : globalThis);

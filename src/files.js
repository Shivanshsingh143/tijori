/* Minimal offline writers: ZIP/XLSX, CSV and image-based PDF. No outside libraries. */
const Files = (() => {
  const enc = new TextEncoder();
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function zip(files) {
    const parts = [], dir = []; let off = 0;
    const le = (n, w) => Array.from({ length: w }, (_, i) => (n >>> (8 * i)) & 255);
    for (const [name, text] of files) {
      const nb = enc.encode(name), d = enc.encode(text), c = crc(d);
      const mid = [...le(20, 2), ...le(0x800, 2), 0, 0, 0, 0, 0x21, 0x5A, ...le(c, 4), ...le(d.length, 4), ...le(d.length, 4), ...le(nb.length, 2), 0, 0];
      parts.push(new Uint8Array([0x50, 0x4B, 3, 4, ...mid]), nb, d);
      dir.push(new Uint8Array([0x50, 0x4B, 1, 2, 20, 0, ...mid, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le(off, 4)]), nb);
      off += 30 + nb.length + d.length;
    }
    const dl = dir.reduce((a, b) => a + b.length, 0);
    return [...parts, ...dir, new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0, ...le(files.length, 2), ...le(files.length, 2), ...le(dl, 4), ...le(off, 4), 0, 0])];
  }
  const x = s => String(s ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = i => i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + String.fromCharCode(65 + i % 26);
  // cols: [{label,type}] type money (paise) | num | text
  function xlsx(title, cols, rows, total) {
    const cell = (v, c, r, i, bold) => {
      const ref = col(i) + r;
      if (v === null || v === undefined || v === '') return '';
      if (typeof v === 'number') return `<c r="${ref}" s="${c.type === 'money' ? (bold ? 4 : 2) : (bold ? 1 : 0)}"><v>${c.type === 'money' ? v / 100 : v}</v></c>`;
      return `<c r="${ref}" t="inlineStr" s="${bold ? 1 : 0}"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
    };
    const all = [cols.map(c => c.label), ...rows, ...(total ? [total] : [])];
    const body = all.map((row, n) => `<row r="${n + 1}">${row.map((v, i) => cell(v, cols[i], n + 1, i, n === 0 || (total && n === all.length - 1))).join('')}</row>`).join('');
    const w = cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(40, Math.max(11, ...all.slice(0, 200).map(r => String(r[i] ?? '').length + 3)))}" customWidth="1"/>`).join('');
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', S = M + 'spreadsheetml/2006/main', R = M + 'officeDocument/2006/relationships';
    return new Blob(zip([
      ['[Content_Types].xml', `${H}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${H}<workbook xmlns="${S}" xmlns:r="${R}"><sheets><sheet name="${x(title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${H}<styleSheet xmlns="${S}"><numFmts count="1"><numFmt numFmtId="164" formatCode="[&gt;=10000000]##\\,##\\,##\\,##0.00;[&gt;=100000]##\\,##\\,##0.00;##,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf/><xf numFmtId="164" fontId="1" applyFont="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ['xl/worksheets/sheet1.xml', `${H}<worksheet xmlns="${S}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w}</cols><sheetData>${body}</sheetData>${rows.length ? `<autoFilter ref="A1:${col(cols.length - 1)}${rows.length + 1}"/>` : ''}</worksheet>`]
    ]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function csv(cols, rows) {
    const q = (v, c) => {
      if (typeof v === 'number') return c.type === 'money' ? (v / 100).toFixed(2) : String(v);
      let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return new Blob(['\ufeff' + [cols.map(c => c.label), ...rows].map(r => r.map((v, i) => q(v, cols[i])).join(',')).join('\r\n')], { type: 'text/csv' });
  }
  // pages: canvases; wmm: paper width in mm
  function pdf(pages, wmm) {
    const parts = [], offs = []; let len = 0;
    const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length; };
    const obj = (n, f) => { offs[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
    put('%PDF-1.4\n');
    obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
    obj(2, () => put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
    pages.forEach((c, i) => {
      const n = 3 + i * 3, W = wmm * 72 / 25.4, H = W * c.height / c.width;
      const img = Uint8Array.from(atob(c.toDataURL('image/jpeg', .92).split(',')[1]), ch => ch.charCodeAt(0));
      const s = `q ${W.toFixed(2)} 0 0 ${H.toFixed(2)} 0 0 cm /I Do Q`;
      obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W.toFixed(2)} ${H.toFixed(2)}]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`));
      obj(n + 1, () => put(`<</Length ${s.length}>>stream\n${s}\nendstream`));
      obj(n + 2, () => { put(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>stream\n`); put(img); put('\nendstream'); });
    });
    const at = len, n = offs.length;
    put(`xref\n0 ${n}\n0000000000 65535 f \n${offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  return { xlsx, csv, pdf };
})();

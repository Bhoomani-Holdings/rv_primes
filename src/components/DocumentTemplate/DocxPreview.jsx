import { useEffect, useState } from "react";
import JSZip from "jszip";

// Renders the real .docx (paragraphs + tables, with bold/italic/colour/size/shading/alignment)
// so the preview is the uploaded document itself. `r(text)` turns {{merge_fields}} into
// highlighted / filled values (supplied by DocumentTemplate).

const kids = (el, name) => Array.from(el.children).filter((c) => c.nodeName === name);
const kid = (el, name) => (el ? kids(el, name)[0] : undefined);
const val = (el) => el?.getAttribute("w:val");
const twipsToPt = (v) => (Number(v) || 0) / 20;

function paragraphStyle(p) {
  const pPr = kid(p, "w:pPr");
  const style = {};
  if (!pPr) return style;
  const jc = val(kid(pPr, "w:jc"));
  if (jc) style.textAlign = jc === "both" ? "justify" : jc === "end" ? "right" : jc === "start" ? "left" : jc;
  const ind = kid(pPr, "w:ind");
  if (ind) {
    const left = ind.getAttribute("w:left") || ind.getAttribute("w:start");
    const hanging = ind.getAttribute("w:hanging");
    const first = ind.getAttribute("w:firstLine");
    if (left) style.paddingLeft = `${twipsToPt(left)}pt`;
    if (hanging) { style.textIndent = `-${twipsToPt(hanging)}pt`; style.paddingLeft = `${twipsToPt(left) || 0}pt`; }
    else if (first) style.textIndent = `${twipsToPt(first)}pt`;
  }
  const sp = kid(pPr, "w:spacing");
  if (sp) {
    if (sp.getAttribute("w:before")) style.marginTop = `${twipsToPt(sp.getAttribute("w:before"))}pt`;
    if (sp.getAttribute("w:after")) style.marginBottom = `${twipsToPt(sp.getAttribute("w:after"))}pt`;
  }
  const shd = kid(pPr, "w:shd")?.getAttribute("w:fill");
  if (shd && shd !== "auto") style.background = `#${shd}`;
  return style;
}

function Paragraph({ p, r }) {
  const runs = kids(p, "w:r").map((run, i) => {
    const rPr = kid(run, "w:rPr");
    const style = {};
    if (kid(rPr, "w:b")) style.fontWeight = 700;
    if (kid(rPr, "w:i")) style.fontStyle = "italic";
    if (kid(rPr, "w:u")) style.textDecoration = "underline";
    const color = val(kid(rPr, "w:color"));
    if (color && color !== "auto") style.color = `#${color}`;
    const sz = val(kid(rPr, "w:sz"));
    if (sz) style.fontSize = `${(Number(sz) / 2 / 11).toFixed(3)}em`; // relative, so it scales with the paper
    const nodes = Array.from(run.children).map((c, j) => {
      if (c.nodeName === "w:t") return <span key={j}>{r(c.textContent)}</span>;
      if (c.nodeName === "w:tab") return <span key={j} className="docx-tab" />;
      if (c.nodeName === "w:br") return <br key={j} />;
      return null;
    });
    return <span key={i} style={style}>{nodes}</span>;
  });
  const empty = !runs.length || !p.textContent;
  return <p className="docx-p" style={paragraphStyle(p)}>{empty ? "\u00a0" : runs}</p>;
}

// Tables are drawn with CSS grid (not <table>) so columns can never overflow the paper:
// every column is minmax(0, Nfr) and text wraps inside its cell on every browser / screen size.
function Table({ tbl, r }) {
  const widths = kids(kid(tbl, "w:tblGrid") || tbl, "w:gridCol").map((c) => Number(c.getAttribute("w:w")) || 1);
  const cols = widths.length || 1;
  const template = widths.map((w) => `minmax(0, ${w}fr)`).join(" ");
  return (
    <div className="docx-table" role="table">
      {kids(tbl, "w:tr").map((tr, i) => (
        <div className="docx-tr" role="row" key={i} data-cols={cols} style={{ gridTemplateColumns: template }}>
          {kids(tr, "w:tc").map((tc, j) => {
            const pr = kid(tc, "w:tcPr");
            const span = Number(val(kid(pr, "w:gridSpan"))) || 1;
            const fill = kid(pr, "w:shd")?.getAttribute("w:fill");
            const border = kid(kid(pr, "w:tcBorders"), "w:top")?.getAttribute("w:color");
            const style = { gridColumn: `span ${span}` };
            if (fill && fill !== "auto") style.background = `#${fill}`;
            if (border && border !== "auto") style.borderColor = `#${border}`;
            if (val(kid(pr, "w:vAlign")) === "center") Object.assign(style, { display: "flex", flexDirection: "column", justifyContent: "center" });
            return (
              <div className="docx-td" role="cell" key={j} style={style} data-full={span >= cols ? "1" : undefined}>
                {kids(tc, "w:p").map((p, k) => <Paragraph key={k} p={p} r={r} />)}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function DocxPreview({ url, r }) {
  const [body, setBody] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const zip = await JSZip.loadAsync(await (await fetch(url)).arrayBuffer());
        const xml = await zip.file("word/document.xml").async("string");
        const doc = new DOMParser().parseFromString(xml, "application/xml");
        const b = doc.getElementsByTagName("w:body")[0];
        if (!cancelled) setBody(Array.from(b.children).filter((c) => c.nodeName === "w:p" || c.nodeName === "w:tbl"));
      } catch {
        if (!cancelled) setError("Unable to load the document preview");
      }
    })();
    return () => { cancelled = true; };
  }, [url]);

  if (error) return <p className="doc-investor-error">{error}</p>;
  if (!body) return <p className="doc-note">Loading document...</p>;
  return (
    <article className="doc-paper docx-render">
      {body.map((node, i) => (node.nodeName === "w:tbl"
        ? <Table key={i} tbl={node} r={r} />
        : <Paragraph key={i} p={node} r={r} />))}
    </article>
  );
}

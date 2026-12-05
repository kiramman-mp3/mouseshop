"""Genera catalogo/index.html: vista local del catálogo agrupada por categoría (abrir con doble clic)."""
import html, json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
items = json.loads((ROOT / "catalogo.json").read_text(encoding="utf-8"))
ORDER = ["Tecnología", "Calzado", "Ropa", "Accesorios", "Perfumes y cuidado personal", "Deportes",
         "Por revisar", "No es producto"]
groups = defaultdict(lambda: defaultdict(list))
for p in items:
    groups[p["categoria"]][p["subcategoria"]].append(p)

e = html.escape
nav, body = [], []
for cat in sorted(groups, key=lambda c: ORDER.index(c) if c in ORDER else 99):
    n = sum(len(v) for v in groups[cat].values())
    cid = "c" + str(abs(hash(cat)) % 10**6)
    nav.append(f'<a href="#{cid}">{e(cat)} <span>{n}</span></a>')
    body.append(f'<section id="{cid}"><h2>{e(cat)} <span>{n}</span></h2>')
    for sub, ps in sorted(groups[cat].items()):
        body.append(f'<h3>{e(sub)} <span>{len(ps)}</span></h3><div class="grid">')
        for p in ps:
            price = f'<b class="price">${p["precio_usd"]:.2f}</b>' if p["precio_usd"] is not None else '<b class="noprice">Sin precio</b>'
            meta = " · ".join(x for x in [p["marca"], p["publico"]] if x)
            body.append(
                f'<article><a href="{e(p["foto"])}" target="_blank"><img loading="lazy" src="{e(p["foto"])}" alt="{e(p["producto"])}"></a>'
                f'<div class="info"><small>#{p["id"]} · {e(meta)}</small><p>{e(p["producto"])}</p>'
                f'<small class="sizes">{e(p["tallas"])}</small>{price}'
                f'{"<em>oferta</em>" if p["oferta"] else ""}</div></article>')
        body.append("</div>")
    body.append("</section>")

priced = sum(1 for p in items if p["precio_usd"] is not None)
page = f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mouse Shop — Catálogo desde WhatsApp</title><style>
:root{{--tinta:#121212;--hueso:#F3EFE6;--queso:#F6C343;--gris:#5E5D58;--oferta:#E5482F}}
*{{box-sizing:border-box}}body{{margin:0;font-family:Inter,system-ui,sans-serif;background:var(--hueso);color:var(--tinta)}}
header{{background:var(--tinta);color:var(--hueso);padding:28px 32px}}header h1{{margin:0 0 6px;font-size:28px}}header p{{margin:0;color:#c9c5bb}}
nav{{position:sticky;top:0;z-index:2;background:var(--hueso);border-bottom:1px solid #d9d4c8;padding:10px 32px;display:flex;flex-wrap:wrap;gap:8px}}
nav a{{text-decoration:none;color:var(--tinta);background:#fff;border-radius:999px;padding:8px 14px;font-weight:600;font-size:14px}}nav a span,h2 span,h3 span{{color:var(--gris);font-weight:500}}
main{{padding:8px 32px 60px}}h2{{font-size:26px;margin:36px 0 4px}}h3{{font-size:17px;margin:22px 0 10px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}}
article{{background:#fff;border-radius:14px;overflow:hidden;display:flex;flex-direction:column}}
article img{{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#eee}}
.info{{padding:10px 12px 12px;display:flex;flex-direction:column;gap:4px}}.info p{{margin:0;font-size:14px;font-weight:600;line-height:1.3}}
small{{color:var(--gris);font-size:12px}}.price{{font-size:16px}}.noprice{{font-size:12px;color:var(--gris);font-weight:500}}
em{{align-self:flex-start;background:var(--oferta);color:var(--tinta);font-style:normal;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px}}
</style></head><body>
<header><h1>Mouse Shop — Catálogo extraído de WhatsApp</h1>
<p>{len(items)} fotos analizadas · {priced} con precio visible · publicaciones del {e(items[0]["fecha_publicacion"])} al {e(items[-1]["fecha_publicacion"])} · el stock real hay que confirmarlo</p></header>
<nav>{"".join(nav)}</nav><main>{"".join(body)}</main></body></html>"""
(ROOT / "index.html").write_text(page, encoding="utf-8")
print("ok", ROOT / "index.html")

"""Arma el catálogo de Mouse Shop a partir del export de WhatsApp.

Entrada:
  - fotos.json  (salida de parse_chat.py: foto + descripción del chat)
  - notas_fotos.txt  (lo que se vio en cada imagen: precio, producto, tecnología...)
  - carpeta con las fotos del export
Salida (en catalogo/):
  - catalogo.json, catalogo.csv (abre en Excel)
  - fotos/<Categoría>/<Subcategoría>/<id>-<nombre>.jpg

Uso: python catalogo/tools/build_catalog.py <fotos.json> <carpeta_fotos>
"""
import csv, json, re, shutil, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
fotos_json, src_dir = Path(sys.argv[1]), Path(sys.argv[2])
items = json.loads(fotos_json.read_text(encoding="utf-8"))

# ---------- notas de las imágenes ----------
notes = defaultdict(list)
for line in (ROOT / "tools" / "notas_fotos.txt").read_text(encoding="utf-8").splitlines()[1:]:
    i, _, txt = line.partition("|")
    if i.strip().isdigit():
        notes[int(i)].append(txt.strip())


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def clean_caption(c):
    c = c.replace(" ", " ")
    c = re.sub(r"[^\w\s\.\,\-\$\/\(\)’'@:+%&]", "", c)
    lines = [re.sub(r"\s+", " ", l).strip(" .") for l in c.splitlines()]
    return " / ".join(l for l in lines if l)


# ---------- reglas de clasificación (orden importa: la primera que calza gana) ----------
RULES = [
    # (categoria, subcategoria, patrones sobre texto normalizado)
    ("No es producto", "Afiches y anuncios", [r"no producto"]),
    ("Tecnología", "Celulares", [r"\biphone\b", r"samsung galaxy s\d", r"\bs23 ultra\b", r"celular"]),
    ("Tecnología", "Laptops", [r"laptop", r"vivobook", r"victus"]),
    ("Tecnología", "Tablets", [r"\btablets?\b", r"galaxy tab"]),
    ("Tecnología", "Relojes inteligentes", [r"apple watch", r"samsung watch", r"galaxy watch", r"smartwatch"]),
    ("Tecnología", "Consolas", [r"playstation", r"\bps5\b"]),
    ("Tecnología", "Accesorios tech", [r"cargador", r"fire tv", r"cable usb"]),
    ("Perfumes y cuidado personal", "Perfumes", [r"perfume", r"splash"]),
    ("Perfumes y cuidado personal", "Cuidado y suplementos", [r"hialuronic", r"colageno", r"collagen", r"vitamina", r"gomitas"]),
    ("Deportes", "Balones", [r"\bbalon\b"]),
    ("Deportes", "Guantes de arquero", [r"guantes"]),
    ("Deportes", "Ciclismo", [r"ciclismo"]),
    ("Deportes", "Vendas y accesorios", [r"kinesio", r"vendas"]),
    ("Calzado", "Pupos (fútbol)", [r"\bpup(o|illo|ilo)s?\b"]),
    ("Calzado", "Botas y botines", [r"\bbot(a|as|in)\b"]),
    ("Calzado", "Mocasines", [r"mocasin"]),
    ("Calzado", "Zapatillas", [r"zapatilla", r"\bsamba\b"]),
    ("Accesorios", "Relojes", [r"\breloj"]),
    ("Accesorios", "Gorras", [r"gorr(a|ita)"]),
    ("Accesorios", "Bolsos", [r"\bbolso"]),
    ("Accesorios", "Billeteras", [r"billetera"]),
    ("Accesorios", "Cinturones", [r"cinturon"]),
    ("Accesorios", "Gafas", [r"gafas"]),
    ("Accesorios", "Mochilas", [r"mochila"]),
    ("Accesorios", "Termos", [r"termo"]),
    ("Ropa", "Conjuntos", [r"conjunto"]),
    ("Ropa", "Chompas y chaquetas", [r"chompa", r"champa", r"chaqueta", r"abrigo", r"rompe vientos"]),
    ("Ropa", "Chalecos", [r"chaleco"]),
    ("Ropa", "Busos y capuchas", [r"\bbusos?\b", r"capucha"]),
    ("Ropa", "Jeans", [r"\bjeans?\b", r"overol"]),
    ("Ropa", "Pantalones y calentadores", [r"pantalon", r"calentador", r"jogger", r"licra", r"bermuda"]),
    ("Ropa", "Camisas", [r"\bcamisas?\b"]),
    ("Ropa", "Camisetas y polos", [r"camiseta", r"\bpolo\b(?! para)", r"crop top", r"top deportivo"]),
    ("Ropa", "Blusas y vestidos", [r"blusa", r"vestido"]),
    ("Ropa", "Ropa interior", [r"interiores", r"boxers?"]),
]

AUDIENCE = [
    ("Bebé", [r"bebe", r"\bmeses\b"]),
    ("Niña", [r"\bnina\b", r"\bnena\b"]),
    ("Niño", [r"\bnino\b(?!@)"]),
    ("Niños (unisex)", [r"nin@", r"ninos", r"\d+\s*-\s*\d+\s*anos", r"\d+\s*anos"]),
    ("Mujer", [r"\bdama\b", r"\bmujer\b"]),
    ("Hombre", [r"caballero", r"cabllero", r"\bhombre\b", r"for him"]),
    ("Unisex", [r"unisex"]),
]

BRANDS = ["ADIDAS", "NIKE", "PUMA", "HOLLISTER", "SKECHERS", "TOMMY HILFIGER", "CALVIN KLEIN", "STORAGE",
          "MICHAEL KORS", "AEROPOSTALE", "GAP", "NEW BALANCE", "HALIFAX TRADERS", "TAHARI", "UNDER ARMOUR",
          "NINE WEST", "GUESS", "JORDAN", "JOMA", "COLUMBIA", "NAUTICA", "LEVI'S", "KENNETH COLE", "INVICTA",
          "REEBOK", "DISNEY", "GUK", "BASS PRO SHOPS", "POLO", "CONVERSE", "VANS", "FOSSIL", "CARTER'S",
          "LITTLE LASS", "KARL LAGERFELD", "QUIKSILVER", "TEMPLARY", "DIVIDED", "FILA", "LATTAFA", "YARA",
          "VICTORIA'S SECRET", "HUGO BOSS", "VERSACE", "CAROLINA HERRERA", "STANLEY", "AVALANCHE", "EXPRESS",
          "AMERICAN EAGLE", "ALDO", "LA TERRA", "ANNE KLEIN", "DOCKERS", "WRANGLER", "CERTIFIED", "COTOPAXI",
          "COLE HAAN", "KENSIE", "DAKINE", "HFX OUTDOORS", "TRUE RELIGION", "STEVE MADDEN", "HURLEY", "SCOTT",
          "GOLEX", "ORBIT", "NEOCELL", "THE ORDINARY", "ZARA", "MARX & DUTCH", "PEACE", "INC", "WEST", "PLACE",
          "CHICKPEA", "ZERO FOXTROT", "FREE PLANET", "SHAKA WEAR", "5.11", "MONTRES PRESTIGE", "APPLE",
          "SAMSUNG", "ASUS", "HP", "AMAZON", "SONY", "JUST", "MPW", "GALAXY"]
BRAND_ALIAS = {"NÁUTICA": "NAUTICA", "QUILKSIVER": "QUIKSILVER", "TÉMPLARY": "TEMPLARY", "LEVI’S": "LEVI'S",
               "CARTER’S": "CARTER'S", "VICTORIA’S SECRET": "VICTORIA'S SECRET", "GAPFIT": "GAP",
               "IPHONE": "APPLE", "PLAYSTATION": "SONY", "VICTUS": "HP", "FIRE TV": "AMAZON",
               "212": "CAROLINA HERRERA", "HUGO": "HUGO BOSS", "BARREDA": "ADIDAS", "SAMBA": "ADIDAS",
               "ZAMBA": "ADIDAS", "PREDATOR": "ADIDAS", "F50": "ADIDAS", "MESSI": "ADIDAS", "COPA PURE": "ADIDAS",
               "PHANTOM": "NIKE", "MERCURIAL": "NIKE", "AIR ZOOM": "NIKE", "CK IN2U": "CALVIN KLEIN", "BASS PRO": "BASS PRO SHOPS", "DURAMO": "ADIDAS", "RESPONSE RUNNER": "ADIDAS", "SPEZIAL": "ADIDAS", "BUSENITZ": "ADIDAS", "SUPERSTAR": "ADIDAS", "FORCE 1": "NIKE", "BLAZER": "NIKE", "L’IL CRITTERS": "VITAFUSION", "L'IL CRITTERS": "VITAFUSION", "KINESIOTAPE": "KINESIO TAPE"}

SIZE_RE = re.compile(r"(talla[s]?[^/]*|\d+(?:\.\d+)?\s*(?:EUR|US)\b[^/]*)", re.I)
PRICE_RE = re.compile(r"(?:PRECIO|etiqueta precio(?: aprox)?)\s+(\d+(?:\.\d+)?)", re.I)


def first_match(rules, text):
    for row in rules:
        *labels, pats = row
        if any(re.search(p, text) for p in pats):
            return labels
    return None


def find_brand(text_upper):
    t = text_upper.replace("’", "'")
    for alias, b in BRAND_ALIAS.items():
        if re.search(r"(?<![A-Z])" + re.escape(alias.replace("’", "'")) + r"(?![A-Z])", t):
            if b in ("ADIDAS", "NIKE") and any(re.search(rf"\b{x}\b", t) for x in ("PUMA",)):
                continue
            return b
    for b in sorted(BRANDS, key=len, reverse=True):
        if re.search(r"(?<![A-Z])" + re.escape(b) + r"(?![A-Z])", t):
            return b
    return ""


def slug(s):
    s = norm(s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:50] or "producto"


catalog = []
for it in items:
    cap = clean_caption(it["caption"])
    vnotes = notes.get(it["id"], [])
    desc_notes = [n for n in vnotes if not n.upper().startswith(("PRECIO ", "ETIQUETA", "(VER", "GPU"))]
    text = " / ".join([cap] + vnotes)
    t = norm(text)

    cat = first_match(RULES, norm(" / ".join(desc_notes))) if desc_notes else None
    cat = cat or first_match(RULES, t) or ["Por revisar", "Sin clasificar"]
    aud = first_match(AUDIENCE, t)
    if cat[0] in ("Tecnología", "No es producto"):
        aud = None
    elif not aud and cat[0] == "Calzado":
        aud = ["Unisex"]

    # precio: etiqueta leída en la foto o mencionado en el texto
    price, price_src = None, ""
    prices = PRICE_RE.findall(" / ".join(vnotes))
    explicit = [n for n in vnotes if re.match(r"PRECIO \d", n)]
    if explicit:
        m = PRICE_RE.search(explicit[-1]); price = float(m.group(1)); price_src = "etiqueta en la foto"
    elif prices:
        price = float(prices[-1]); price_src = "etiqueta en la foto"
    m = re.search(r"precio\s+(\d+)\s*\$|\$\s*(\d+)", cap, re.I)
    if price is None and m:
        price = float(m.group(1) or m.group(2)); price_src = "mensaje del chat"
    oferta = bool(re.search(r"precio (oferta|promo|bomba|especial)|excelente precio", t))
    verificar = "verificar" in t or "?" in " ".join(explicit)

    def first_seg(txt):
        txt = re.sub(r"^\s*(nuevo ingreso\w*|ya disponible|disponible\w*)\s*[/.]?\s*", "", txt, flags=re.I)
        segs = [x.strip(" /.") for x in txt.split(" / ") if x.strip(" /.")]
        return segs[0] if segs else ""
    if desc_notes:  # la nota de la foto es la descripción más precisa
        name = re.split(r";| \(", desc_notes[0])[0]
        name = re.sub(r"^(NO PRODUCTO: )?(TECNOLOGIA )?(celular |laptop |tablet |smartwatch |consola |accesorio: )?", "", name, flags=re.I)
    else:
        name = first_seg(cap)
    sizes = "; ".join(dict.fromkeys(s.strip() for s in SIZE_RE.findall(cap)))[:120]

    catalog.append({
        "id": it["id"],
        "categoria": cat[0],
        "subcategoria": cat[1],
        "publico": aud[0] if aud else "",
        "marca": find_brand(text.upper()),
        "producto": name[:120],
        "tallas": sizes,
        "precio_usd": price,
        "precio_fuente": price_src + (" (verificar)" if verificar else ""),
        "oferta": "sí" if oferta else "",
        "descripcion_chat": cap,
        "notas_foto": " · ".join(vnotes),
        "fecha_publicacion": it["date"],
        "foto_original": it["file"],
    })

# ---------- salida ----------
out_fotos = ROOT / "fotos"
if out_fotos.exists():
    shutil.rmtree(out_fotos)
for p in catalog:
    folder = out_fotos / p["categoria"] / p["subcategoria"]
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / f"{p['id']:03d}-{slug(p['marca'] + ' ' + p['producto'])}.jpg"
    shutil.copy2(src_dir / p["foto_original"], dest)
    p["foto"] = dest.relative_to(ROOT).as_posix()

(ROOT / "catalogo.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=1), encoding="utf-8")
cols = ["id", "categoria", "subcategoria", "publico", "marca", "producto", "tallas", "precio_usd",
        "precio_fuente", "oferta", "descripcion_chat", "notas_foto", "fecha_publicacion", "foto"]
with open(ROOT / "catalogo.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore", delimiter=";")
    w.writeheader(); w.writerows(catalog)

sys.stdout.reconfigure(encoding="utf-8")
print(len(catalog), "fotos procesadas")
for (c, s), n in sorted(Counter((p["categoria"], p["subcategoria"]) for p in catalog).items()):
    print(f"{n:4d}  {c} › {s}")
print("con precio:", sum(1 for p in catalog if p["precio_usd"] is not None))
print("sin marca:", [p["id"] for p in catalog if not p["marca"] and p["categoria"] != "No es producto"])
print("sin publico (ropa/calzado):", [p["id"] for p in catalog if not p["publico"] and p["categoria"] in ("Ropa", "Calzado")])

"""Une cada foto del export de WhatsApp con su descripción (solo mensajes de la tienda)."""
import json, re, sys
from pathlib import Path

src = Path(sys.argv[1]); out = Path(sys.argv[2])
text = (src / "_chat.txt").read_text(encoding="utf-8").replace("\u200e", "")
msg_re = re.compile(r"^\[(\d{1,2}/\d{1,2}/\d{2}), ([^\]]+)\] ([^:]+):(?: |$)", re.M)
starts = list(msg_re.finditer(text))
items = []
for i, m in enumerate(starts):
    body = text[m.end(): starts[i + 1].start() if i + 1 < len(starts) else len(text)].strip()
    for att in re.findall(r"<adjunto: ([^>]+\.jpg)>", body):
        caption = re.sub(r"<adjunto: [^>]+>", "", body).strip()
        items.append({"file": att, "date": m.group(1), "author": m.group(3).strip(" ~"), "caption": caption})
present = {p.name for p in src.glob("*.jpg")}
items = [x for x in items if x["file"] in present]
for n, x in enumerate(items, 1): x["id"] = n
out.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(items), "fotos con mensaje;", len(present), "fotos en el zip")
from collections import Counter; print(Counter(x["author"] for x in items))
print(sum(1 for x in items if not x["caption"]), "sin descripción")

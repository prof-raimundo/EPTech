import html
import json
import re
import textwrap
import unicodedata
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT_DIR / "src" / "content"
MEDIA_DIR = ROOT_DIR / "public" / "media"

PALETTE = [
    {"border": "#465564", "head": "#465564", "bg": "#F1F5F9", "text": "#0F172A", "pill": "#E2E8F0"},
    {"border": "#008241", "head": "#008241", "bg": "#ECFDF5", "text": "#006834", "pill": "#D1FAE5"},
    {"border": "#0F766E", "head": "#0F766E", "bg": "#F0FDFA", "text": "#115E59", "pill": "#CCFBF1"},
    {"border": "#2563EB", "head": "#2563EB", "bg": "#EFF6FF", "text": "#1E40AF", "pill": "#DBEAFE"},
    {"border": "#B45309", "head": "#B45309", "bg": "#FFFBEB", "text": "#92400E", "pill": "#FEF3C7"},
    {"border": "#4F46E5", "head": "#4F46E5", "bg": "#EEF2FF", "text": "#3730A3", "pill": "#E0E7FF"},
    {"border": "#7C3AED", "head": "#7C3AED", "bg": "#F5F3FF", "text": "#5B21B6", "pill": "#EDE9FE"},
]


def esc(s: str) -> str:
    return html.escape(s or "", quote=True)


def strip_accents(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", s or "") if not unicodedata.combining(c))


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", strip_accents(s).lower()).strip()


def clean_title(raw: str) -> str:
    s = re.sub(r"\s*\(Descri[çc][ãa]o Textual[^)]*\)", "", raw or "", flags=re.I)
    s = re.sub(r"\[(?:INFOGR[ÁA]FICO|ILUSTRA[ÇC][ÃA]O|MAPA CONCEITUAL|FLUXOGRAMA|S[ÍI]NTESE VISUAL|FIGURA)[^\]]*\]\s*", "", s, flags=re.I)
    s = re.sub(r"^DESCRI[ÇC][ÃA]O TEXTUAL DETALHADA E CONTEXTUALIZADA\s*[—–\-:]?\s*", "", s, flags=re.I)
    s = re.sub(r"\s*\[(?:Descri[çc][ãa]o|Infogr[áa]fico|Ilustra[çc][ãa]o)[^\]]*\]", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip(" —–-:|")
    return s or "Recurso Visual Estruturado"


def wrap_lines(text: str, width: int, max_lines: int = 8) -> list:
    clean = re.sub(r"\s+", " ", (text or "").strip())
    if not clean:
        return []
    lines = textwrap.wrap(clean, width=width, break_long_words=False, break_on_hyphens=False)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        if len(lines[-1]) > 3:
            lines[-1] = lines[-1].rstrip(" .,;:") + "…"
    return lines


def extract_subtitle(detalhes: list) -> str:
    for line in detalhes:
        m = re.match(r"^(?:T[íi]tulo(?:\s+visual(?:\s+do\s+infogr[áa]fico)?)?|Fun[çc][ãa]o Pedag[óo]gica|Objetivo(?:\s+pedag[óo]gico|\s+do\s+mapa)?|Contexto pedag[óo]gico|Prop[óo]sito pedag[óo]gico)\s*:\s*(.+)$", line.strip(), re.I)
        if m:
            val = re.sub(r"\s*(?:Fun[çc][ãa]o Pedag[óo]gica|Fonte|Estrutura visual|Formato visual).*$", "", m.group(1), flags=re.I).strip()
            if val:
                return val[:120] + ("…" if len(val) > 120 else "")
    return "Diagrama estruturado com rótulos textuais explícitos (DUA · Tech Education 3.0)"


def filter_meta_lines(detalhes: list) -> list:
    out = []
    for raw in detalhes:
        t = re.sub(r"^[•\-–—]\s*", "", raw.strip())
        tn = norm(t)
        if not t:
            continue
        if any(
            tn.startswith(p)
            for p in (
                "fonte:",
                "conformidade dua:",
                "publico e acessibilidade:",
                "acessibilidade (dua):",
                "integracao curricular:",
                "descricao textual detalhada",
                "infografico 1 —",
                "infografico 2 —",
            )
        ):
            continue
        if re.match(r"^(?:funcao pedagogica|objetivo pedagogico|objetivo do mapa|proposito pedagogico|contexto pedagogico|titulo|titulo visual|titulo do infografico)\s*:", tn):
            # Mantém se contiver blocos inline depois
            if not re.search(r"(?:Bloco|Etapa|Passo|Coluna|Faixa|Segmento|Caixa|Pilar|Filtro|Barreira|Ramo)\s*\d", t, re.I):
                continue
        if re.match(r"^(?:estrutura visual|formato visual|organizacao visual|orientacao espacial|layout e organizacao|contexto e organizacao|estrutura espacial|estrutura conceitual|infografico em tres|fluxograma sequencial|representacao em fluxograma)", tn):
            if not re.search(r"(?:Bloco|Etapa|Passo|Coluna|Faixa|Segmento|Caixa|Pilar|Filtro|Barreira|Ramo)\s*\d", t, re.I):
                continue
        out.append(t)
    return out


def parse_timeline_segments(full_text: str):
    # Procura 3 segmentos com duração em minutos (ex.: "Bloco 1 — 12 min (24%): ...")
    pattern = re.compile(
        r"(?:Segmento|Bloco|Etapa|Fase)\s*(\d+)\s*[—–\-:]\s*(\d{1,2})\s*min(?:utos)?(?:\s*\([^)]*\))?\s*:?\s*([^]+?)(?=(?:Segmento|Bloco|Etapa|Fase)\s*\d+\s*[—–\-:]\s*\d{1,2}\s*min|Fonte:|Acessibilidade|$)",
        re.I,
    )
    matches = list(pattern.finditer(full_text))
    if len(matches) >= 2:
        segs = []
        for m in matches[:4]:
            num = int(m.group(1))
            mins = int(m.group(2))
            body = re.sub(r"\s+", " ", m.group(3)).strip(" .•-")
            # Tenta extrair título curto se houver "Intitulado 'X'" ou "X:"
            m_title = re.search(r"(?:intitulado|r[óo]tulo)\s*['\"“]?([^'\"”.:]+)['\"”]?", body, re.I)
            if m_title:
                seg_title = m_title.group(1).strip()
            else:
                seg_title = body.split(":")[0].split(".")[0].strip()[:36]
            segs.append({"num": num, "mins": mins, "title": seg_title or f"Etapa {num}", "body": body})
        total = sum(s["mins"] for s in segs)
        if 30 <= total <= 65:
            return segs
    return None


def parse_labeled_items(detalhes: list):
    content_lines = filter_meta_lines(detalhes)
    items = []
    central_node = None
    decision_notes = []

    for line in content_lines:
        ln = norm(line)
        # Nó central (para Mapas Conceituais)
        if re.match(r"^(?:no central|nucleo central|nivel 1|bloco superior)\b", ln):
            parts = line.split(":", 1)
            central_node = parts[1].strip() if len(parts) > 1 else line
            continue
        # Ramos de decisão / regras finais
        if re.match(r"^(?:se sim|se nao|regra de ouro|rodape|conclusao|transicao|ponto de partida|linha de fronteira)\b", ln):
            decision_notes.append(line)
            continue

        # Caso uma linha contenha múltiplos itens inline: "(1) ... → (2) ... → (3) ..."
        inline_steps = re.findall(r"\((\d+)\)\s*([^→\n]+)", line)
        if len(inline_steps) >= 3 and not items:
            for num_s, body_s in inline_steps[:6]:
                items.append({"badge": f"PASSO {num_s}", "title": f"Etapa {num_s}", "body": body_s.strip(" .→;")})
            continue

        # Caso tenha "Bloco 1 — Título: Corpo", "Painel Esquerdo — ...", "Quadro A — ...", "Cena Esquerda ..."
        m = re.match(
            r"^(?:\[(\d+)\]\s*|((?:Bloco|Coluna|Faixa|Etapa|Passo|Caixa|Pilar|Filtro|Barreira|Marco|Painel|Quadro|Cena|Lado|Folha|Bancada|Ramo|Degrau|Cen[áa]rio|N[íi]vel|Eixo|Prato|Item|Camada)\s*(?:\[?\d+\]?|[A-F]|Superior|Inferior|Esquerdo|Esquerda|Direito|Direita|Central|da esquerda|da direita)?)\s*(?:\([^)]*\))?\s*[—–\-:]?\s*)(.+)$",
            line,
            re.I,
        )
        if m:
            badge_raw = m.group(1) or m.group(2) or f"ITEM {len(items)+1}"
            rest = m.group(3).strip()
            split_m = re.match(r"^([^:]{4,82}):\s*(.+)$", rest)
            if split_m:
                title = split_m.group(1).strip(" '\"")
                body = split_m.group(2).strip()
            else:
                dot_m = re.match(r"^([^.]{6,72})\.\s+(.+)$", rest)
                if dot_m:
                    title = dot_m.group(1).strip()
                    body = dot_m.group(2).strip()
                else:
                    title = badge_raw.upper()
                    body = rest
            items.append({
                "badge": badge_raw.upper()[:26],
                "title": title[:72] + ("…" if len(title) > 72 else ""),
                "body": body,
            })
        else:
            # Parágrafo descritivo normal
            if ":" in line[:65]:
                k, v = line.split(":", 1)
                items.append({"badge": f"PONTO {len(items)+1}", "title": k.strip()[:52], "body": v.strip()})
            else:
                items.append({"badge": f"PONTO {len(items)+1}", "title": f"Bloco {len(items)+1}", "body": line})

    # Se ainda ficou com 1 bloco gigante contendo setas "→", divide pelas setas
    if len(items) == 1 and items[0]["body"].count("→") >= 2:
        parts = [p.strip(" .") for p in items[0]["body"].split("→") if p.strip()]
        items = [
            {"badge": f"ETAPA {i+1}", "title": p.split("(")[0].strip()[:44], "body": p}
            for i, p in enumerate(parts[:6])
        ]

    return central_node, items[:7], decision_notes[:3]


def render_svg_header(width: int, title: str, subtitle: str, badge: str) -> str:
    title_trim = title[:72] + ("…" if len(title) > 72 else "")
    sub_trim = subtitle[:106] + ("…" if len(subtitle) > 106 else "")
    return f"""  <rect x="0" y="0" width="{width}" height="74" rx="16" fill="#0F172A"/>
  <rect x="0" y="58" width="{width}" height="16" fill="#0F172A"/>
  <rect x="{width - 178}" y="14" width="154" height="22" rx="11" fill="#008241"/>
  <text x="{width - 101}" y="29" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="10" font-weight="700" fill="#FFFFFF">{esc(badge)}</text>
  <text x="28" y="33" font-family="Kanit, Inter, Segoe UI, sans-serif" font-size="17.5" font-weight="700" fill="#FFFFFF">{esc(title_trim)}</text>
  <text x="28" y="55" font-family="Inter, Segoe UI, sans-serif" font-size="11.5" fill="#CBD5E1">{esc(sub_trim)}</text>"""


def build_timeline_svg(aula_num: int, title: str, subtitle: str, segs: list) -> str:
    W = 960
    total_min = sum(s["mins"] for s in segs) or 50
    bar_w = 904
    gap = 6
    usable_w = bar_w - gap * (len(segs) - 1)
    n = len(segs)
    card_gap = 24
    card_w = int((bar_w - card_gap * (n - 1)) / n)
    chars_per_line = max(24, int((card_w - 28) / 6.6))

    wrapped = [wrap_lines(s["body"], chars_per_line, max_lines=7) for s in segs]
    max_lines = max((len(w) for w in wrapped), default=3)
    card_h = max(168, 86 + max_lines * 17 + 22)
    H = 180 + card_h + 38

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">',
        f'  <title id="title">{esc(title)}</title>',
        f'  <desc id="desc">{esc(subtitle)}</desc>',
        '  <defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#0F172A"/></marker></defs>',
        f'  <rect width="{W}" height="{H}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>',
        render_svg_header(W, title, subtitle, f"AULA {aula_num:02d} · 50 MIN"),
    ]

    # Barra proporcional
    x = 28
    for i, s in enumerate(segs):
        pct = round((s["mins"] / total_min) * 100)
        seg_w = max(120, int(usable_w * (s["mins"] / total_min)))
        if i == n - 1:
            seg_w = (28 + bar_w) - x
        pal = PALETTE[i % 3]
        parts.append(f'  <rect x="{x}" y="92" width="{seg_w}" height="54" rx="10" fill="{pal["head"]}"/>')
        parts.append(f'  <text x="{x + seg_w/2:.0f}" y="114" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="13" font-weight="700" fill="#FFFFFF">{s["mins"]} min ({pct}%)</text>')
        parts.append(f'  <text x="{x + seg_w/2:.0f}" y="133" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="10.5" fill="{pal["pill"]}">{esc(s["title"][:28])}</text>')
        x += seg_w + gap

    # Cards detalhados
    for i, s in enumerate(segs):
        cx = 28 + i * (card_w + card_gap)
        cy = 168
        pal = PALETTE[i % 3]
        parts.append(f'  <rect x="{cx}" y="{cy}" width="{card_w}" height="{card_h}" rx="12" fill="#FFFFFF" stroke="{pal["border"]}" stroke-width="2"/>')
        parts.append(f'  <rect x="{cx+14}" y="{cy+14}" width="118" height="22" rx="11" fill="{pal["head"]}"/>')
        parts.append(f'  <text x="{cx+73}" y="{cy+29}" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="10" font-weight="700" fill="#FFFFFF">ETAPA {s["num"]} · {s["mins"]} MIN</text>')
        t_lines = wrap_lines(s["title"], max(20, int((card_w - 28) / 7.8)), max_lines=2)
        ty = cy + 54
        for tl in t_lines:
            parts.append(f'  <text x="{cx+14}" y="{ty}" font-family="Kanit, Inter, sans-serif" font-size="14" font-weight="700" fill="#0F172A">{esc(tl)}</text>')
            ty += 18
        by = ty + 6
        for bl in wrapped[i]:
            parts.append(f'  <text x="{cx+14}" y="{by}" font-family="Inter, Segoe UI, sans-serif" font-size="11.5" fill="#334155">{esc(bl)}</text>')
            by += 17
        if i < n - 1:
            ax1 = cx + card_w + 3
            ax2 = cx + card_w + card_gap - 5
            ay = cy + card_h // 2
            parts.append(f'  <line x1="{ax1}" y1="{ay}" x2="{ax2}" y2="{ay}" stroke="#0F172A" stroke-width="2" marker-end="url(#arr)"/>')

    parts.append(f'  <text x="28" y="{H - 14}" font-family="Inter, Segoe UI, sans-serif" font-size="10.5" fill="#64748B">Aula {aula_num:02d} · Roteiro proporcional ({total_min} min) · EPTech — Tech Education 3.0 · DUA</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def build_grid_or_flow_svg(
    aula_num: int,
    title: str,
    subtitle: str,
    kind_badge: str,
    central_node: str,
    items: list,
    notes: list,
    is_flow: bool = False,
) -> str:
    W = 960
    parts = []
    y_cursor = 92

    # Bloco de Nó Central (Mapas Conceituais)
    if central_node:
        c_lines = wrap_lines(central_node, 86, max_lines=3)
        ch = 36 + len(c_lines) * 18
        parts.append(f'  <rect x="90" y="{y_cursor}" width="780" height="{ch}" rx="12" fill="#0F172A" stroke="#008241" stroke-width="2.2"/>')
        parts.append(f'  <rect x="108" y="{y_cursor + 10}" width="110" height="18" rx="9" fill="#008241"/>')
        parts.append(f'  <text x="163" y="{y_cursor + 23}" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" font-weight="700" fill="#FFFFFF">NÚCLEO CENTRAL</text>')
        cy = y_cursor + 44
        for cl in c_lines:
            parts.append(f'  <text x="108" y="{cy}" font-family="Kanit, Inter, sans-serif" font-size="13.5" font-weight="600" fill="#FFFFFF">{esc(cl)}</text>')
            cy += 18
        # Linha conectora vertical
        parts.append(f'  <line x1="480" y1="{y_cursor + ch}" x2="480" y2="{y_cursor + ch + 22}" stroke="#008241" stroke-width="2.2" marker-end="url(#arrGreen)"/>')
        y_cursor += ch + 28

    if not items:
        items = [{"badge": "SÍNTESE", "title": title[:46], "body": subtitle}]

    n = len(items)
    # Define colunas por linha (2, 3 ou 4)
    if n <= 2:
        rows = [items]
    elif n == 3:
        rows = [items]
    elif n == 4:
        rows = [items[:2], items[2:]] if max(len(x["body"]) for x in items) > 150 else [items]
    elif n == 5:
        rows = [items[:3], items[3:]]
    elif n == 6:
        rows = [items[:3], items[3:]]
    else:
        rows = [items[:4], items[4:]]

    global_idx = 0
    for row in rows:
        cols = len(row)
        gap = 20 if cols <= 3 else 14
        card_w = int((904 - gap * (cols - 1)) / cols)
        chars_title = max(18, int((card_w - 28) / 7.8))
        chars_body = max(22, int((card_w - 28) / 6.5))

        t_wrapped = [wrap_lines(it["title"], chars_title, max_lines=3) for it in row]
        b_wrapped = [wrap_lines(it["body"], chars_body, max_lines=12 if cols <= 2 else 10) for it in row]

        row_h = max(
            135,
            max(46 + len(t_wrapped[k]) * 18 + 10 + len(b_wrapped[k]) * 16 + 18 for k in range(cols)),
        )

        # Centraliza a última linha se tiver menos cards
        total_row_w = cols * card_w + (cols - 1) * gap
        start_x = int((W - total_row_w) / 2)

        for k, it in enumerate(row):
            # Em ilustrações comparativas de 2 colunas, usa Âmbar (alerta/evitar) à esquerda e Verde Esmeralda (adequado) à direita
            if cols == 2 and "ILUSTRA" in kind_badge:
                pal = PALETTE[4] if k == 0 else PALETTE[1]
            else:
                pal = PALETTE[global_idx % len(PALETTE)]
            cx = start_x + k * (card_w + gap)
            cy = y_cursor

            parts.append(f'  <rect x="{cx}" y="{cy}" width="{card_w}" height="{row_h}" rx="12" fill="#FFFFFF" stroke="{pal["border"]}" stroke-width="2"/>')
            parts.append(f'  <rect x="{cx}" y="{cy}" width="{card_w}" height="32" rx="10" fill="{pal["head"]}"/>')
            parts.append(f'  <rect x="{cx}" y="{cy+22}" width="{card_w}" height="10" fill="{pal["head"]}"/>')
            badge_txt = f"{global_idx+1}. {it['badge']}" if not re.match(r"^\d", it["badge"]) else it["badge"]
            parts.append(f'  <text x="{cx+12}" y="{cy+21}" font-family="JetBrains Mono, Consolas, monospace" font-size="10" font-weight="700" fill="#FFFFFF">{esc(badge_txt[:28])}</text>')

            ty = cy + 52
            for tl in t_wrapped[k]:
                parts.append(f'  <text x="{cx+12}" y="{ty}" font-family="Kanit, Inter, sans-serif" font-size="13.5" font-weight="700" fill="#0F172A">{esc(tl)}</text>')
                ty += 18

            by = ty + 4
            for bl in b_wrapped[k]:
                parts.append(f'  <text x="{cx+12}" y="{by}" font-family="Inter, Segoe UI, sans-serif" font-size="11.2" fill="#334155">{esc(bl)}</text>')
                by += 16

            if is_flow and k < cols - 1:
                ax1 = cx + card_w + 2
                ax2 = cx + card_w + gap - 4
                ay = cy + row_h // 2
                parts.append(f'  <line x1="{ax1}" y1="{ay}" x2="{ax2}" y2="{ay}" stroke="#008241" stroke-width="2.2" marker-end="url(#arrGreen)"/>')

            global_idx += 1

        y_cursor += row_h + 18

    # Faixa de decisão / síntese final (se houver)
    for note in notes:
        n_lines = wrap_lines(note, 108, max_lines=3)
        nh = 20 + len(n_lines) * 16
        is_nao = "nao" in norm(note[:15])
        bg = "#FFFBEB" if is_nao else "#ECFDF5"
        bd = "#B45309" if is_nao else "#008241"
        tx = "#92400E" if is_nao else "#006834"
        parts.append(f'  <rect x="28" y="{y_cursor}" width="904" height="{nh}" rx="10" fill="{bg}" stroke="{bd}" stroke-width="1.5"/>')
        ny = y_cursor + 21
        for nl in n_lines:
            parts.append(f'  <text x="42" y="{ny}" font-family="Inter, Segoe UI, sans-serif" font-size="11.2" font-weight="600" fill="{tx}">{esc(nl)}</text>')
            ny += 16
        y_cursor += nh + 12

    H = y_cursor + 26
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">',
        f'  <title id="title">{esc(title)}</title>',
        f'  <desc id="desc">{esc(subtitle)}</desc>',
        '  <defs><marker id="arrGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#008241"/></marker></defs>',
        f'  <rect width="{W}" height="{H}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>',
        render_svg_header(W, title, subtitle, kind_badge),
        *parts,
        f'  <text x="28" y="{H - 12}" font-family="Inter, Segoe UI, sans-serif" font-size="10.5" fill="#64748B">Aula {aula_num:02d} · EPTech — Tech Education 3.0 · Recurso vetorial acessível (DUA / A4)</text>',
        "</svg>",
    ]
    return "\n".join(svg)


def generate_for_discipline(disc_id: str, force: bool = False):
    disc_content = CONTENT_DIR / disc_id
    out_dir = MEDIA_DIR / disc_id
    out_dir.mkdir(parents=True, exist_ok=True)

    created = 0
    skipped = 0

    for aula_file in sorted(disc_content.glob("aula-*.json")):
        data = json.loads(aula_file.read_text(encoding="utf-8"))
        aula_num = data["ordem"]
        rv_idx = 0
        for bloco in data.get("blocos", []):
            if bloco.get("tipo") != "recurso-visual":
                continue
            rv_idx += 1
            stem = f"aula-{aula_num:02d}-rv-{rv_idx:02d}"

            # Se já existe imagem raster gerada (.jpg/.webp/.png), preserva-a e pula SVG
            if any((out_dir / f"{stem}{ext}").exists() for ext in (".webp", ".png", ".jpg", ".jpeg")):
                skipped += 1
                continue

            out_svg = out_dir / f"{stem}.svg"
            if out_svg.exists() and not force:
                skipped += 1
                continue

            title = clean_title(bloco.get("titulo", ""))
            detalhes = bloco.get("detalhes", [])
            subtitle = extract_subtitle(detalhes)
            full_text = " ".join([title] + detalhes)
            tn = norm(title)

            segs = parse_timeline_segments(full_text)
            if segs:
                svg_content = build_timeline_svg(aula_num, title, subtitle, segs)
            else:
                central, items, notes = parse_labeled_items(detalhes)
                is_ilus = "ilustracao" in norm(bloco.get("titulo", ""))
                is_map = "mapa conceitual" in tn
                is_flow = any(k in tn for k in ("fluxograma", "fluxo", "ciclo", "passo", "jornada", "sintese visual", "arvore", "decisao", "continuidade", "trilha"))
                badge = (
                    f"ILUSTRAÇÃO · A{aula_num:02d}"
                    if is_ilus
                    else f"MAPA · AULA {aula_num:02d}"
                    if is_map
                    else f"FLUXO · AULA {aula_num:02d}"
                    if is_flow
                    else f"INFOGRÁFICO · A{aula_num:02d}"
                )
                svg_content = build_grid_or_flow_svg(
                    aula_num, title, subtitle, badge, central, items, notes, is_flow=is_flow
                )

            out_svg.write_text(svg_content, encoding="utf-8")
            created += 1

    print(f"[{disc_id}] SVGs gerados: {created} | preservados (existentes): {skipped}")


if __name__ == "__main__":
    generate_for_discipline("introdia", force=False)

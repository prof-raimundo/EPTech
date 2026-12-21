import json
import re
import unicodedata
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT_DIR / "src" / "content"
MEDIA_DIR = ROOT_DIR / "public" / "media"
DOCS_DIR = ROOT_DIR / "docs"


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
    return s or "Recurso Visual Didático"


def classify_visual_type(title: str) -> str:
    tn = norm(title)
    if "ilustracao" in tn:
        return "Ilustração Editorial Comparativa"
    if "mapa conceitual" in tn:
        return "Mapa Conceitual Ilustrado"
    if "fluxograma" in tn or "sintese visual" in tn or "arvore" in tn or "decisao" in tn:
        return "Fluxograma / Síntese Visual Ilustrada"
    return "Infográfico Editorial Ilustrado"


def choose_atmosphere(aula_num: int, title: str) -> str:
    tn = norm(title)
    if any(k in tn for k in ("mito", "erro", "vies", "opaca", "insegura", "inadequada", "fragil", "recusada")):
        return (
            "transição atmosférica narrativa da esquerda (tons quentes âmbar/sépia e nuvens de alerta para o equívoco/risco) "
            "para a direita (tons luminosos verde-esmeralda, azul-petróleo e luz clara para a prática técnica e ética adequada)"
        )
    if aula_num <= 4:
        return (
            "fundo atmosférico em gradiente quente creme/bege-claro à esquerda evoluindo para azul-petróleo suave "
            "e brilho verde-esmeralda institucional à direita, transmitindo descoberta científica acessível"
        )
    if aula_num <= 12:
        return (
            "fundo atmosférico editorial em transição de pergaminho histórico / luz dourada suave à esquerda "
            "para fluxos de dados azul-cobalto e verde-esmeralda luminoso à direita"
        )
    if aula_num <= 20:
        return (
            "fundo atmosférico equilibrado combinando azul-ardósia institucional, verde-água e acentos âmbar dourado, "
            "evocando cidadania digital, transparência ética e mundo do trabalho"
        )
    return (
        "fundo atmosférico moderno de laboratório e inovação social, transitando de bege-claro editorial para "
        "verde-esmeralda, azul-cobalto e azul-noturno tecnológico luminoso com circuitos sutis"
    )


def summarize_dua_elements(detalhes: list) -> list:
    clean_items = []
    for raw in detalhes:
        t = re.sub(r"^[•\-–—]\s*", "", raw.strip())
        tn = norm(t)
        if not t:
            continue
        if any(tn.startswith(p) for p in ("fonte:", "conformidade dua:", "publico e acessibilidade:")):
            continue
        clean_items.append(t)
    return clean_items


def build_master_prompt(aula_num: int, aula_titulo: str, rv_idx: int, titulo: str, detalhes: list) -> str:
    visual_type = classify_visual_type(titulo)
    clean_t = clean_title(titulo)
    headline = re.sub(r"^(?:Infogr[áa]fico|Ilustra[çc][ãa]o|Figura|Mapa Conceitual|Fluxograma)\s*\d*\s*[—–\-:]?\s*", "", clean_t, flags=re.I).strip()
    headline_upper = headline.upper()
    atmosphere = choose_atmosphere(aula_num, clean_t)
    elements = summarize_dua_elements(detalhes)
    elements_text = "\n".join(f"- {el}" for el in elements[:10])

    prompt = f"""Crie um {visual_type} panorâmico de altíssima qualidade editorial (1408x768, proporção 16:9) seguindo EXATAMENTE o mesmo estilo visual da imagem de referência 'IA - Verões e Invernos.png':

ESTILO VISUAL OBRIGATÓRIO (REFERÊNCIA):
- Estilo revista científica / Visual Thinking / HQ educativa moderna (nível National Geographic / Superinteressante).
- Contornos nítidos desenhados a nanquim escuro (#1E293B) com coloração pictórica rica, sombreamento suave, brilho luminoso sutil e texturas orgânicas (papel, vidro, luz, circuitos sutis).
- Fundo contínuo com {atmosphere} (evitar fundo branco chapado com caixas corporativas frias).
- Metáforas visuais concretas, personagens brasileiros diversos quando houver estudantes/profissionais, ícones ilustrados e conexões orgânicas (trilhas luminosas, setas curvas desenhadas à mão, faixas narrativas).

TÍTULO PRINCIPAL NO TOPO (EM PORTUGUÊS DO BRASIL, CAIXA ALTA CONDENSADA EM NEGRITO):
"{headline_upper}"

CONTEÚDO PEDAGÓGICO DA AULA {aula_num:02d} ({aula_titulo}) A REPRESENTAR VISUALMENTE:
{elements_text}

REGRAS DE TIPOGRAFIA E QUALIDADE (OBRIGATÓRIAS):
- Todo texto na imagem deve estar em Português do Brasil (PT-BR) perfeitamente grafado e acentuado, com rótulos curtos e diretos (2 a 6 palavras por ponto — nunca parágrafos longos).
- Garantir alto contraste entre letras e fundo, legibilidade confortável em tela e em impressão A4.
- Manter margens de respiro limpas nas quatro bordas; NÃO incluir brasões, selos governamentais, marcas d'água ou assinaturas no canto.
- Nome de referência deste recurso: aula-{aula_num:02d}-rv-{rv_idx:02d}.png."""
    return prompt


def generate_prompts(disc_id: str = "introdia"):
    disc_dir = CONTENT_DIR / disc_id
    media_dir = MEDIA_DIR / disc_id
    index_data = json.loads((disc_dir / "index.json").read_text(encoding="utf-8"))

    manifest = []
    md_lines = [
        f"# Caderno de Prompts Mestres — {index_data['titulo']} (`{disc_id}`)",
        "",
        "**Padrão visual de referência:** `public/media/referencia/IA - Verões e Invernos.png` (`1408 × 768 px`, estilo infográfico editorial ilustrado com tipografia PT-BR integrada).  ",
        "**Total de aulas:** 40  ",
        "",
        "> Use `python scripts/batch_generate_images.py --only-missing` para geração automática via Gemini API com a imagem de referência, ou copie qualquer prompt abaixo para gerar manualmente no Gemini / Nano Banana e depois execute `python scripts/convert_and_sync_media.py`.",
        "",
    ]

    current_mod = None
    for aula_file in sorted(disc_dir.glob("aula-*.json")):
        data = json.loads(aula_file.read_text(encoding="utf-8"))
        aula_num = data["ordem"]
        mod_num = data.get("modulo")
        mod_title = data.get("modulo_titulo", "")

        if mod_num != current_mod:
            current_mod = mod_num
            md_lines.append(f"## Módulo {mod_num} — {mod_title}")
            md_lines.append("")

        rv_idx = 0
        for bloco in data.get("blocos", []):
            if bloco.get("tipo") != "recurso-visual":
                continue
            rv_idx += 1
            stem = f"aula-{aula_num:02d}-rv-{rv_idx:02d}"
            target_png = media_dir / f"{stem}.png"
            has_png = target_png.exists()

            prompt_text = build_master_prompt(
                aula_num=aula_num,
                aula_titulo=data["titulo"],
                rv_idx=rv_idx,
                titulo=bloco.get("titulo", ""),
                detalhes=bloco.get("detalhes", []),
            )

            entry = {
                "disciplina": disc_id,
                "modulo": mod_num,
                "aula": aula_num,
                "rv_idx": rv_idx,
                "stem": stem,
                "arquivo_destino": f"public/media/{disc_id}/{stem}.png",
                "tipo_visual": classify_visual_type(bloco.get("titulo", "")),
                "titulo": clean_title(bloco.get("titulo", "")),
                "status_png_1408x768": "pronto" if has_png else "pendente",
                "midia_atual": bloco.get("midia", ""),
                "prompt": prompt_text,
            }
            manifest.append(entry)

            status_badge = "✅ PRONTO (PNG 1408×768)" if has_png else "⏳ PENDENTE"
            md_lines.append(f"### `{stem}.png` — {entry['titulo']} ({status_badge})")
            md_lines.append(f"- **Aula:** {data['titulo']} · **Tipo:** {entry['tipo_visual']}")
            md_lines.append("```text")
            md_lines.append(prompt_text)
            md_lines.append("```")
            md_lines.append("")

    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    json_out = DOCS_DIR / f"prompts-imagens-{disc_id}.json"
    md_out = DOCS_DIR / f"prompts-imagens-{disc_id}.md"

    json_out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    md_out.write_text("\n".join(md_lines), encoding="utf-8")

    prontos = sum(1 for x in manifest if x["status_png_1408x768"] == "pronto")
    print(f"Prompts gerados: {len(manifest)} | Já em PNG padrão: {prontos} | Pendentes: {len(manifest) - prontos}")
    print(f"  JSON: {json_out}")
    print(f"  MD:   {md_out}")


if __name__ == "__main__":
    generate_prompts("introdia")

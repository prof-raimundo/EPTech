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


def detect_archetype(title: str, detalhes: list) -> dict:
    full_n = norm(title + " " + " ".join(detalhes[:5]))
    tn = norm(title)

    # Arquétipo C: Ilustração Editorial Narrativa / Cena Comparativa
    if "ilustracao" in tn:
        return {
            "id": "C",
            "nome": "Ilustração Editorial Narrativa / Cena Dupla",
            "orientacao": "Paisagem (16:9) ou equilibrada conforme a cena",
            "estilo": (
                "Estilo ilustração didática editorial de livro técnico/HQ limpa de altíssima definição (padrão 'Aula 01 — Ilustração 1 — Ficção × Realidade'): "
                "título forte em azul-escuro no topo, subtítulo e caixa discreta de Função Pedagógica, dois painéis ilustrados ricos e detalhados lado a lado "
                "com personagens brasileiros realistas e expressivos, selos coloridos no topo de cada painel (vermelho/âmbar para alerta ou equívoco, verde-esmeralda para prática adequada), "
                "balões de destaque curtos em PT-BR e faixas de conclusão na base de cada painel."
            ),
        }

    # Arquétipo B: Fluxograma / Árvore de Decisão / Funil Vertical
    if any(k in full_n for k in ("vertical", "funil", "arvore de decisao", "fluxograma de verificacao", "fluxograma decisorio", "de cima para baixo", "painel vertical")):
        return {
            "id": "B",
            "nome": "Fluxograma / Roteiro Decisório Vertical",
            "orientacao": "Retrato / Vertical (9:16 ou 3:4) para leitura fluida de cima para baixo",
            "estilo": (
                "Estilo infográfico editorial vertical minimalista de livro didático (padrão 'Aula 02 — Infográfico 2 — Chave de Classificação em 3 Passos'): "
                "fundo papel creme editorial levemente texturizado (#F5F4EE), cabeçalho superior com linha fina separadora e título em CAIXA ALTA condensada negrito, "
                "blocos numerados com etiquetas vermelhas/escuras destacadas (01, 02, 03...), conectores ortogonais nítidos com rótulos explícitos [ SIM ] e [ NÃO ], "
                "e quadro de síntese dos critérios na base. Sem excesso de ornamentos — máxima clareza lógica."
            ),
        }

    # Arquétipo D: Linha do Tempo / Evolução Histórica Pictórica Atmosférica
    if any(k in full_n for k in ("linha do tempo", "veroes", "invernos", "evolucao", "jornada do projeto integrador", "trilha de 20 semanas", "da aula 01 ao projeto")):
        return {
            "id": "D",
            "nome": "Infográfico Pictórico de Jornada / Linha do Tempo",
            "orientacao": "Paisagem panorâmica (16:9)",
            "estilo": (
                "Estilo infográfico editorial de revista científica / Visual Thinking de alto acabamento (padrão 'IA - Verões e Invernos.png' e 'Aula 01 — Trilha de Formação'): "
                "fundo claro editorial em papel creme ou transição atmosférica suave, progressão visual rica da esquerda para a direita com marcos ilustrados, "
                "colunas/fases coloridas com ícones limpos, linha tracejada de fronteira quando aplicável e tipografia condensada impecável em PT-BR."
            ),
        }

    # Arquétipo A: Infográfico Editorial Horizontal (Escada, Pilares, Mapa Conceitual, 50 min)
    return {
        "id": "A",
        "nome": "Infográfico Editorial Horizontal / Diagrama Estruturado",
        "orientacao": "Paisagem (16:9) ou equilibrada (4:3) conforme o número de blocos",
        "estilo": (
            "Estilo infográfico editorial de livro didático moderno / NotebookLM de altíssimo padrão (padrão 'Aula 14 — Checklist do Auditor Júnior em IA' e 'Aula 01 — Trilha de Formação'): "
            "fundo claro em tom papel creme levemente texturizado (#F5F4EE), título principal em CAIXA ALTA condensada negrito no topo esquerdo, subtítulo em destaque, "
            "numeração grande (01, 02, 03, 04) com paleta institucional equilibrada (terracota/âmbar, verde-esmeralda, verde-petróleo, azul-ardósia), "
            "ícones técnicos limpos, hierarquia tipográfica impecável e ótima leitura tanto em tela quanto em impressão A4."
        ),
    }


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


def build_master_prompt(aula_num: int, aula_titulo: str, rv_idx: int, titulo: str, detalhes: list) -> tuple:
    arch = detect_archetype(titulo, detalhes)
    clean_t = clean_title(titulo)
    headline = re.sub(
        r"^(?:Infogr[áa]fico|Ilustra[çc][ãa]o|Figura|Mapa Conceitual|Fluxograma)\s*\d*\s*[—–\-:]?\s*",
        "",
        clean_t,
        flags=re.I,
    ).strip()
    elements = summarize_dua_elements(detalhes)
    elements_text = "\n".join(f"- {el}" for el in elements[:10])

    prompt = f"""Crie um recurso visual didático de altíssima qualidade editorial (Arquétipo {arch['id']} — {arch['nome']}):

PROPORÇÃO E ORIENTAÇÃO IDEAL:
- {arch['orientacao']} (não distorcer nem espremer elementos para caber em formato rígido).

ESTILO VISUAL E QUALIDADE (OBRIGATÓRIO):
- {arch['estilo']}

TÍTULO PRINCIPAL NO TOPO (PORTUGUÊS DO BRASIL):
"{headline.upper()}"

CONTEÚDO PEDAGÓGICO DA AULA {aula_num:02d} ({aula_titulo}):
{elements_text}

REGRAS DE QUALIDADE E TIPOGRAFIA:
- Todo texto na imagem deve estar em Português do Brasil (PT-BR) com ortografia e acentuação perfeitas, usando títulos e legendas curtas e objetivas.
- Alto contraste e nitidez editorial para leitura em tela e impressão A4.
- NÃO incluir marcas d'água, logotipos de ferramentas (como 'Gemini Notebook'), brasões ou selos governamentais.
- Salvar como: aula-{aula_num:02d}-rv-{rv_idx:02d}.png (ou .webp)."""
    return arch, prompt


def generate_prompts(disc_id: str = "introdia"):
    disc_dir = CONTENT_DIR / disc_id
    media_dir = MEDIA_DIR / disc_id
    index_data = json.loads((disc_dir / "index.json").read_text(encoding="utf-8"))

    manifest = []
    md_lines = [
        f"# Caderno de Prompts Mestres (4 Arquétipos Oficiais) — {index_data['titulo']} (`{disc_id}`)",
        "",
        "**Referência de estilo:** acervo oficial das Aulas 01–16 + `public/media/referencia/IA - Verões e Invernos.png`  ",
        "**Regra de proporção:** livre e adaptada ao conteúdo (paisagem `16:9` para trilhas/cenas/escadas, retrato `9:16` para fluxogramas verticais, equilibrada para mapas conceituais).  ",
        "",
        "> **Dica de fluxo:** salve as imagens geradas em `public/media/inbox/` (pode usar tanto `aula-32-rv-02.png` quanto nomes descritivos como `Aula 32 — Infográfico 2 — ...png`) e rode:",
        "> `python scripts/convert_and_sync_media.py --inbox public/media/inbox`",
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
            has_official = (media_dir / f"{stem}.webp").exists() or (media_dir / f"{stem}.png").exists()

            arch, prompt_text = build_master_prompt(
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
                "arquetipo": f"{arch['id']} — {arch['nome']}",
                "orientacao_sugerida": arch["orientacao"],
                "titulo": clean_title(bloco.get("titulo", "")),
                "status": "pronto" if has_official else "pendente",
                "midia_atual": bloco.get("midia", ""),
                "prompt": prompt_text,
            }
            manifest.append(entry)

            status_badge = "✅ PRONTO (Oficial no Portal)" if has_official else "⏳ PENDENTE (Gerar)"
            md_lines.append(f"### `{stem}` — {entry['titulo']} ({status_badge})")
            md_lines.append(f"- **Aula:** {data['titulo']} · **Arquétipo:** {entry['arquetipo']} · **Orientação:** {entry['orientacao_sugerida']}")
            if not has_official:
                md_lines.append("```text")
                md_lines.append(prompt_text)
                md_lines.append("```")
            md_lines.append("")

    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    json_out = DOCS_DIR / f"prompts-imagens-{disc_id}.json"
    md_out = DOCS_DIR / f"prompts-imagens-{disc_id}.md"

    json_out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    md_out.write_text("\n".join(md_lines), encoding="utf-8")

    prontos = sum(1 for x in manifest if x["status"] == "pronto")
    print(f"Prompts atualizados: {len(manifest)} total | Oficiais prontos: {prontos} | Pendentes (Aulas 16-40): {len(manifest) - prontos}")


if __name__ == "__main__":
    generate_prompts("introdia")

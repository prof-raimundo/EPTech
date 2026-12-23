import json
import re
import unicodedata
from pathlib import Path
from docx import Document
from docx.oxml.text.paragraph import CT_P
from docx.oxml.table import CT_Tbl
from docx.table import Table
from docx.text.paragraph import Paragraph

ROOT_DIR = Path(__file__).resolve().parent.parent
DISCIPLINAS_DIR = ROOT_DIR / "disciplinas"
OUTPUT_CONTENT_DIR = ROOT_DIR / "src" / "content"
PUBLIC_MEDIA_DIR = ROOT_DIR / "public" / "media"
AUDIT_REPORT_PATH = ROOT_DIR / "audit-report.md"

AUTORIA_PADRAO = {
    "autor": "Prof. Raimundo Nonato de Sousa",
    "formacao": [
        "Especialista em Docência para a Educação Profissional e Tecnológica",
        "Especialista em Tecnologias Educacionais para a Educação Básica",
        "Bacharel em Sistemas de Informação",
    ],
    "aviso_legal": "Material didático de autoria independente destinado ao Ensino Técnico Profissionalizante.",
}

LOWERCASE_WORDS = {
    "a", "as", "o", "os", "ao", "aos", "à", "às",
    "de", "da", "das", "do", "dos",
    "e", "em", "na", "nas", "no", "nos",
    "com", "para", "por", "pelo", "pela", "sem", "sob", "sobre", "entre", "ou", "×", "vs.",
}

UPPERCASE_ACRONYMS = {
    "IA", "AM", "LGPD", "DUA", "TI", "EPT", "PPC", "AGI", "GPU", "GPUS", "CPU",
    "API", "PDF", "CSV", "JSON", "HTML", "CSS", "II", "III", "IV",
}

FICHA_HEADER_HINTS = [
    "campo curricular",
    "campo institucional",
    "campo de identificacao",
    "parametro curricular",
    "elemento curricular",
    "dados institucionais",
    "ficha de identificacao",
]

FICHA_KEY_HINTS = [
    "curso", "eixo", "componente", "localizacao", "duracao", "carga horaria",
    "tema central", "competencia", "habilidade", "conhecimentos previos",
    "pre-requisitos", "integracao", "modulo", "semana", "produto", "evidencia",
    "instituicao", "versao", "fechamento", "objetivos", "alternativa offline",
    "posicao na trilha", "estrategia", "avaliacao", "aula",
]

VISUAL_CONTINUATION_PREFIXES = [
    "titulo:",
    "funcao pedagogica:",
    "objetivo pedagogico:",
    "objetivo do mapa:",
    "fonte:",
    "formato visual",
    "estrutura visual",
    "estrutura conceitual",
    "composicao",
    "bloco ",
    "faixa ",
    "acessibilidade (dua):",
    "estrutura em",
    "caixa ",
    "infografico em",
    "cena dividida",
    "fluxograma sequencial",
    "etapa de origem:",
    "contexto da cena:",
    "fluxo em ",
]

BOX_RULES = [
    # Ordem importa: mais específicos primeiro
    (["SITUACAO-PROBLEMA", "SITUACAO PROBLEMA"], "situacao-problema", "SITUAÇÃO-PROBLEMA"),
    (["DESCRICAO TEXTUAL DETALHADA", "DESCRICAO TEXTUAL"], "descricao-dua", "DESCRIÇÃO TEXTUAL DETALHADA (DUA)"),
    (
        [
            "ALTERNATIVA OFFLINE",
            "ACESSIBILIDADE E CONTINGENCIA",
            "ACESSIBILIDADE E ALTERNATIVA",
            "ACESSIBILIDADE E DUA",
            "ACESSIBILIDADE (DUA)",
            "CONTINGENCIA OFFLINE",
            "AVALIACAO E ALTERNATIVA OFFLINE",
            "FICHA TECNICA DA ATIVIDADE PRATICA E ACESSIBILIDADE",
        ],
        "acessibilidade-dua",
        "ACESSIBILIDADE E ALTERNATIVA OFFLINE (DUA)",
    ),
    (
        [
            "MISSAO POS-AULA",
            "MISSAO PARA A AULA",
            "ATIVIDADE DE CONSOLIDACAO",
            "CONSOLIDACAO PARA A PROXIMA AULA",
            "CONSOLIDACAO POS-AULA",
            "POS-AULA",
            "PREPARACAO PARA A AULA",
        ],
        "missao-pos-aula",
        "ATIVIDADE DE CONSOLIDAÇÃO",
    ),
    (["SINTESE DA AULA"], "sintese", "SÍNTESE DA AULA"),
    (["ERROS FREQUENTES"], "erros-frequentes", "ERROS FREQUENTES"),
    (["CONEXAO INTERDISCIPLINAR"], "conexao-interdisciplinar", "CONEXÃO INTERDISCIPLINAR"),
    (["DICA PROFISSIONAL", "APLICACAO PROFISSIONAL"], "dica-profissional", "DICA PROFISSIONAL"),
    (["CONCEITO-CHAVE", "CONCEITO CHAVE", "IMPORTANTE", "CONHECIMENTOS PREVIOS", "ORIENTACOES AO ESTUDANTE", "ORIENTACAO DE ESTUDO"], "conceito-chave", "CONCEITO-CHAVE"),
    (["ATENCAO", "SEGURANCA"], "atencao", "ATENÇÃO"),
    (
        [
            "DESAFIO",
            "ATIVIDADE PRATICA",
            "PROCEDIMENTOS NUMERADOS",
            "FICHA DE ATIVIDADE PRATICA",
            "TEXTO PARA AUDITORIA",
            "ESPACO PARA A VERSAO REVISADA",
        ],
        "desafio",
        "ATIVIDADE PRÁTICA",
    ),
    (["ETICA"], "etica", "ÉTICA E PRIVACIDADE"),
    (["SUSTENTABILIDADE"], "sustentabilidade", "SUSTENTABILIDADE"),
    (["CURIOSIDADE", "SAIBA MAIS"], "curiosidade", "SAIBA MAIS"),
    (
        ["EXEMPLO COMENTADO", "ESTUDO DE CASO", "CASO SIMULADO", "CENARIO SIMULADO", "SOLUCAO COMENTADA"],
        "estudo-caso",
        "ESTUDO DE CASO / EXEMPLO",
    ),
]


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def norm(text: str) -> str:
    return re.sub(r"\s+", " ", strip_accents(text).lower()).strip()


def clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def iter_block_items(doc):
    parent_elm = doc.element.body
    for child in parent_elm.iterchildren():
        if isinstance(child, CT_P):
            yield Paragraph(child, doc)
        elif isinstance(child, CT_Tbl):
            yield Table(child, doc)


def get_cell_paragraphs(cell) -> list:
    return [clean_text(p.text) for p in cell.paragraphs if clean_text(p.text)]


def extract_table_matrix(table: Table) -> list:
    rows = []
    for row in table.rows:
        cells = [clean_text(cell.text) for cell in row.cells]
        if any(cells):
            rows.append(cells)
    return rows


def get_heading_level(paragraph: Paragraph):
    st = (paragraph.style.name or "").strip().lower() if paragraph.style else ""
    m = re.match(r"^(?:heading|título|titulo)\s*(\d+)$", st)
    if m:
        return int(m.group(1))
    return None


def smart_title_case(text: str) -> str:
    letters = [ch for ch in text if ch.isalpha()]
    if not letters:
        return text
    upper_ratio = sum(1 for ch in letters if ch.isupper()) / len(letters)
    if upper_ratio < 0.72:
        return text

    tokens = text.split(" ")
    out = []
    for idx, tok in enumerate(tokens):
        m = re.match(r"^([^\wÀ-ÿ]*)([\wÀ-ÿ\-]+)([^\wÀ-ÿ]*)$", tok)
        if not m:
            out.append(tok)
            continue
        pre, core, suf = m.groups()
        core_up = core.upper()
        core_lo = core.lower()
        if core_up in UPPERCASE_ACRONYMS:
            formatted = core_up
        elif re.match(r"^v\d+$", core_lo):
            formatted = core_lo
        elif idx > 0 and core_lo in LOWERCASE_WORDS:
            formatted = core_lo
        elif "-" in core:
            parts = core.split("-")
            formatted = "-".join(
                p.upper() if p.upper() in UPPERCASE_ACRONYMS else p.capitalize()
                for p in parts
            )
        else:
            formatted = core.capitalize()
        out.append(f"{pre}{formatted}{suf}")
    return " ".join(out)


def clean_theme_string(raw: str) -> str:
    s = clean_text(raw)
    if not s:
        return ""
    # Remove prefixos institucionais ou de guia que tenham sobrado
    s = re.sub(
        r"^(?:Guia de Estudo(?:\s+do\s+Estudante)?\s*[—–\-:]?\s*)?(?:Aula\s*\d+\s*(?:\([^)]*\))?\s*[—–\-:]?\s*)",
        "",
        s,
        flags=re.IGNORECASE,
    ).strip()
    # Corta metadados extras colados ao final
    cut_patterns = [
        r"\s+(?:EEEP\s+Prof|Governo\s+do\s+Estado|SEDUC-CE|Curso\s+T[eé]cnico|Componente\s+Curricular|Introdu[cç][aã]o\s+[àa]\s+Intelig[eê]ncia\s+Artificial|M[oó]dulo\s+\d+|Semana\s+\d+|Dura[cç][aã]o\s*:|Aula\s+\d+\s+de\s+\d+).*$",
        r"\s*[•|]\s*(?:M[oó]dulo\s+\d+|Semana\s+\d+|Aula\s+\d+|Dura[cç][aã]o|Curso\s+T[eé]cnico|EEEP|SEDUC).*$",
    ]
    for pat in cut_patterns:
        s = re.sub(pat, "", s, flags=re.IGNORECASE).strip()

    s = s.strip(" —–-:|•.")
    # Se começar com "Semana XX • Módulo X (...) — Tema" ou "• Tema", extrai o tema após o último separador
    m_after_meta = re.match(
        r"^(?:Semana\s+\d+|M[oó]dulo\s+\d+).*?[—–•|]\s*([^—–•|]+(?:\([^)]*\))?)$",
        s,
        flags=re.IGNORECASE,
    )
    if m_after_meta:
        s = m_after_meta.group(1).strip()

    # Caso tenha sobrado apenas metadado de semana/módulo/duração
    if re.match(r"^(?:Semana\s+\d+|M[oó]dulo\s+\d+|Curso\s+T[eé]cnico|Componente|Introdu[cç][aã]o\s+[àa]\s+IA)", s, re.IGNORECASE):
        return ""

    s = smart_title_case(s)
    return s.strip(" —–-:|•.")


def extract_clean_title(top_lines: list, ficha: dict, order: int) -> str:
    theme = ""
    aula_re = re.compile(r"aula\s*0?" + str(order) + r"\b", re.IGNORECASE)

    # Prioriza linhas de título reais (contendo "Guia de Estudo" ou "Aula XX:") em vez de tarjas de cabeçalho
    ordered_indices = sorted(
        range(len(top_lines)),
        key=lambda i: (
            0 if ("guia de estudo" in norm(top_lines[i]) or re.search(r"aula\s*0?" + str(order) + r"\s*:", top_lines[i], re.IGNORECASE)) else 1,
            1 if ("material didatico ept" in norm(top_lines[i]) and "guia de estudo" not in norm(top_lines[i])) else 0,
            i,
        ),
    )

    for i in ordered_indices:
        line = top_lines[i]
        if aula_re.search(line):
            cand = clean_theme_string(line)
            if cand and len(cand) >= 4 and norm(cand) not in ("material didatico ept",):
                theme = cand
                break
            # Se a linha da aula não tiver o tema (ex.: "GUIA DE ESTUDO DO ESTUDANTE — AULA 31"), olha a próxima linha
            if i + 1 < len(top_lines):
                nxt = top_lines[i + 1]
                cand2 = ""
                if re.match(r"^(?:Semana|M[oó]dulo)\s+\d+", nxt, re.IGNORECASE):
                    # Separa por '•' ou '|' fora de parênteses e pega o último segmento real
                    parts = [p.strip() for p in re.split(r"\s*[•|]\s*", nxt) if p.strip()]
                    last_part = parts[-1] if parts else nxt
                    # Se o último segmento ainda começa com "Módulo X (...) — Tema", pega depois do travessão fora de parênteses
                    m_dash = re.match(r"^(?:M[oó]dulo|Semana)\s+\d+[^—–]*[—–]\s*(.+)$", last_part, re.IGNORECASE)
                    if m_dash:
                        cand2 = clean_theme_string(m_dash.group(1))
                    else:
                        cand2 = clean_theme_string(last_part)
                else:
                    cand2 = clean_theme_string(nxt)
                if cand2 and len(cand2) >= 4:
                    theme = cand2
                    break

    if not theme:
        # Fallback: procura na ficha técnica
        for k, v in ficha.items():
            if "tema central" in norm(k):
                theme = clean_text(v).rstrip(".")
                break

    if not theme:
        theme = f"Guia de Estudo {order:02d}"

    return f"Aula {order:02d}: {theme}"


def is_institutional_cover_text(text: str) -> bool:
    u = norm(text)
    if any(
        k in u
        for k in [
            "governo do estado do ceara",
            "secretaria da educacao",
            "seduc-ce",
            "eeep prof",
            "espaco reservado",
            "assinatura visual oficial",
            "material didatico ept",
            "guia de estudo do estudante",
            "guia de estudo — aula",
            "guia de estudo - aula",
            "ensino medio integrado",
            "curso tecnico em informatica integrado",
            "ficha de identificacao curricular",
            "ficha de identificacao da aula",
            "identificacao curricular da aula",
            "identificacao da aula no planejamento",
            "quadro de identificacao",
            "quadro 1 — identificacao",
            "quadro 1 — ficha",
            "tabela 1 — identificacao",
            "atualizar campo",
        ]
    ):
        return True
    if re.match(r"^(?:aula\s+\d+\s*:|modulo\s+\d+|semana\s+\d+|componente curricular\s*:|fonte\s*:)", u):
        return True
    return False


def looks_like_ficha_table(table: Table, matrix: list) -> bool:
    if not matrix:
        return False
    first_cell_n = norm(matrix[0][0])

    # Caso especial 1x1: "FICHA DE IDENTIFICAÇÃO DA AULA XX ..."
    if len(matrix) == 1 and len(matrix[0]) == 1:
        return "ficha de identificacao" in first_cell_n

    cols = len(matrix[0])
    if cols != 2:
        return False

    if any(h in first_cell_n for h in FICHA_HEADER_HINTS):
        return True

    # Verifica quantas células/linhas têm chaves curriculares conhecidas
    key_hits = 0
    for row in matrix:
        for cell_idx, cell_val in enumerate(row):
            cn = norm(cell_val)
            if cell_idx == 0 and any(cn.startswith(kh) or kh in cn[:35] for kh in FICHA_KEY_HINTS):
                key_hits += 1
            elif ":" in cell_val:
                left = norm(cell_val.split(":", 1)[0])
                if any(kh in left for kh in FICHA_KEY_HINTS):
                    key_hits += 1
    return key_hits >= 2


def parse_ficha_table(table: Table, matrix: list) -> dict:
    ficha = {}
    if len(matrix) == 1 and len(matrix[0]) == 1:
        paras = get_cell_paragraphs(table.rows[0].cells[0])
        for p in paras:
            if "ficha de identificacao" in norm(p):
                # Remove cabeçalho inline se houver
                p = re.sub(r"^FICHA DE IDENTIFICA[ÇC][ÃA]O[^:]*?(?=[A-ZÀ-ÿ][a-zà-ÿ]+\s*[^:]*:)", "", p, flags=re.IGNORECASE).strip()
            # Pode ter múltiplos pares "Chave: Valor." ou um par por parágrafo
            if ":" in p:
                k, v = p.split(":", 1)
                k = k.strip(" •-:")
                v = v.strip()
                if k and v and len(k) < 60:
                    ficha[k] = v
        return ficha

    for row in matrix:
        c0 = row[0].strip()
        c1 = row[1].strip() if len(row) > 1 else ""
        c0_n = norm(c0)

        # Ignora linha de cabeçalho da tabela de ficha
        if any(h in c0_n for h in FICHA_HEADER_HINTS) and (
            "especificacao" in norm(c1) or "aula" in norm(c1) or "detalhamento" in norm(c1) or not c1
        ):
            continue

        # Caso estilo Aula 01 / Aula 07: cada célula contém "Chave: Valor"
        both_kv = (
            ":" in c0
            and ":" in c1
            and len(c0.split(":", 1)[0]) <= 38
            and len(c1.split(":", 1)[0]) <= 38
            and bool(c0.split(":", 1)[1].strip())
            and bool(c1.split(":", 1)[1].strip())
        )
        if both_kv:
            for cell_text in (c0, c1):
                k, v = cell_text.split(":", 1)
                k = k.strip(" :")
                v = v.strip()
                if k and v:
                    ficha[k] = v
        else:
            k = c0.rstrip(":").strip()
            v = c1.strip()
            if k and v:
                ficha[k] = v
    return ficha


def is_visual_resource_title(text: str) -> bool:
    t = text.strip().lstrip("[").strip()
    tn = norm(t)
    return bool(
        re.match(
            r"^(?:infografico|ilustracao|mapa conceitual|fluxograma|figura\s+\d+|sintese visual)\b",
            tn,
        )
    )


def has_dua_signal(text: str) -> bool:
    tn = norm(text)
    return any(
        k in tn
        for k in [
            "descricao textual",
            "(dua)",
            "acessibilidade",
            "desenho universal",
            "alternativa offline",
            "contingencia offline",
        ]
    )


def detect_box_type(text: str):
    stripped = text.strip()
    # Extrai eventual etiqueta entre colchetes no início: [ETIQUETA] Resto...
    bracket_label = ""
    rest = stripped
    m_br = re.match(r"^\[([^\]]+)\]\s*(.*)$", stripped)
    if m_br:
        bracket_label = m_br.group(1).strip()
        rest = m_br.group(2).strip()

    head_for_match = norm((bracket_label + " " + rest[:120]).strip())
    head_start = norm(bracket_label if bracket_label else stripped[:90])

    # Situação-problema pode vir depois de [ATENÇÃO], [DESAFIO DE SALA] ou "PARE E REFLITA —"
    if "situacao-problema" in head_for_match[:110] or "situacao problema" in head_for_match[:110]:
        return "situacao-problema", "SITUAÇÃO-PROBLEMA"

    for keywords, box_type, label in BOX_RULES:
        for kw in keywords:
            kw_n = kw.lower()
            if head_start.startswith(kw_n) or (bracket_label and kw_n in norm(bracket_label)):
                return box_type, label

    # Checa se começa com "PESQUISA" + consolidação
    if bracket_label and "pesquisa" in norm(bracket_label) and "consolidacao" in norm(rest[:80]):
        return "missao-pos-aula", "ATIVIDADE DE CONSOLIDAÇÃO"

    return None, None


def is_gabarito_box(text: str) -> bool:
    head = norm(text.strip().lstrip("[").strip()[:60])
    return head.startswith("gabarito comentado") or head.startswith("gabarito")


def classify_h1_section(title: str) -> str:
    tn = norm(title)
    if tn == "sumario":
        return "sumario"
    has_exerc = "exercicio" in tn
    has_quiz = "quiz" in tn
    has_gab = "gabarito" in tn
    has_auto = "autoavaliacao" in tn
    has_gloss = "glossario" in tn
    has_ref = "referencia" in tn

    # "Gabarito Comentado do Quiz" contém "quiz", mas é exclusivamente gabarito!
    if has_gab and not has_exerc:
        return "gabarito"
    if has_exerc or has_quiz:
        return "quiz"
    if has_auto and (has_gloss or has_ref):
        return "mista_final"
    if has_auto:
        return "autoavaliacao"
    if has_gloss and has_ref:
        return "glossario_ref"
    if has_gloss:
        return "glossario"
    if has_ref:
        return "referencias"
    return "conteudo"


def is_autoavaliacao_table(matrix: list) -> bool:
    if len(matrix) < 2 or len(matrix[0]) < 2:
        return False
    header_n = norm(" ".join(matrix[0]))
    body_sample = norm(" ".join(" ".join(r) for r in matrix[1:3]))
    if any(k in header_n for k in ["autoavaliacao", "criterio de aprendizagem", "indicador de prontidao", "indicador de desempenho", "o que consigo fazer", "criterio de desempenho", "consigo explicar"]):
        if any(k in header_n + " " + body_sample for k in ["sim", "parcial", "ainda nao", "domino", "seguranca", "consigo"]):
            return True
    if "[ ] sim" in body_sample or "sim, com seguranca" in header_n or "sim, domino" in header_n:
        return True
    return False


def is_glossario_table(matrix: list) -> bool:
    if len(matrix) < 2 or len(matrix[0]) != 2:
        return False
    h0 = norm(matrix[0][0])
    h1 = norm(matrix[0][1])
    return any(k in h0 for k in ["termo", "conceito", "expressao", "sigla"]) and any(
        k in h1 for k in ["definicao", "significado", "explicacao"]
    )


def parse_quiz_or_gabarito_items(lines: list) -> list:
    items = []
    current = None
    letter_to_num = {"A": 1, "B": 2, "C": 3, "D": 4, "E": 5, "F": 6}

    for raw in lines:
        line = clean_text(raw)
        if not line:
            continue
        # Ignora linhas de preenchimento (ex.: "___________")
        if re.fullmatch(r"[_\-\.\s]+", line):
            continue
        # Ignora cabeçalho do bloco de gabarito
        if norm(line.lstrip("[")).startswith("gabarito comentado"):
            continue

        num = None
        body = None

        # Padrão 1: "Questão 1: 1. ..." ou "Questão 1 (Tipo A): ..." ou "Questão 1 — Resposta B: ..."
        m1 = re.match(
            r"^(?:Quest[aã]o|Q)\s*(\d+)\s*(?:[:—–\-]\s*(?:\d+[\.\)]\s*)?|\(([^)]+)\)\s*[:—–\-]?\s*(?:\d+[\.\)]\s*)?)(.+)$",
            line,
            re.IGNORECASE,
        )
        # Padrão 2: "1. ..." ou "1) ..."
        m2 = re.match(r"^(\d+)[\.\)]\s+(.+)$", line)
        # Padrão 3: "1 (Tipo A): ..." (sem ponto após o número)
        m3 = re.match(r"^(\d+)\s*\(([^)]+)\)\s*[:—–\-]\s*(.+)$", line)
        # Padrão 4: "Tipo A: ..." (Aula 37)
        m4 = re.match(r"^Tipo\s+([A-F])\s*[:—–\-]\s*(.+)$", line, re.IGNORECASE)

        if m1:
            num = int(m1.group(1))
            tag = m1.group(2)
            rest = m1.group(3).strip()
            body = f"({tag}) {rest}" if tag else rest
        elif m2:
            num = int(m2.group(1))
            body = m2.group(2).strip()
        elif m3:
            num = int(m3.group(1))
            body = f"({m3.group(2)}) {m3.group(3).strip()}"
        elif m4:
            letter = m4.group(1).upper()
            num = letter_to_num[letter]
            body = f"(Tipo {letter}) {m4.group(2).strip()}"

        if num is not None and body:
            if current:
                items.append(current)
            current = {"numero": num, "texto": body}
        elif current:
            # Continuação (ex.: alternativas a) b) c) d) ou complemento da resposta)
            sep = "\n" if re.match(r"^[a-e]\)", line, re.IGNORECASE) else " "
            current["texto"] += sep + line

    if current:
        items.append(current)
    return items


def parse_quiz_table(matrix: list) -> list:
    items = []
    if len(matrix) < 2:
        return items
    for idx, row in enumerate(matrix[1:], start=1):
        cells = [c.strip() for c in row if c.strip()]
        if not cells:
            continue
        if len(cells) >= 3:
            # Ex.: Tipo | Questão | Critério / Enunciado
            tipo = cells[0]
            enunciado = " — ".join(cells[1:])
            texto = f"[{tipo}] {enunciado}"
        elif len(cells) == 2:
            tipo, enunciado = cells[0], cells[1]
            # Remove eventual "1." redundante no início do enunciado
            enunciado = re.sub(r"^\d+[\.\)]\s*", "", enunciado)
            texto = f"[{tipo}] {enunciado}"
        else:
            texto = cells[0]
        items.append({"numero": idx, "texto": texto})
    return items


def parse_gabarito_table(matrix: list) -> list:
    items = []
    if len(matrix) < 2:
        return items
    for idx, row in enumerate(matrix[1:], start=1):
        if len(row) >= 2:
            q_label = row[0].strip()
            ans = " ".join(c.strip() for c in row[1:] if c.strip())
            m = re.search(r"(\d+)", q_label)
            num = int(m.group(1)) if m else idx
            items.append({"numero": num, "texto": ans})
    return items


def parse_aula_docx(docx_path: Path, fallback_order: int, modulo_info: dict = None) -> dict:
    doc = Document(str(docx_path))

    aula_data = {
        "arquivo_origem": docx_path.name,
        "ordem": fallback_order,
        "slug": f"aula-{fallback_order:02d}",
        "titulo": f"Aula {fallback_order:02d}",
        "modulo": modulo_info["numero"] if modulo_info else None,
        "modulo_titulo": modulo_info["titulo"] if modulo_info else None,
        "autoria": AUTORIA_PADRAO,
        "ficha_tecnica": {},
        "blocos": [],
        "quiz": [],
        "gabarito": [],
        "autoavaliacao": [],
        "glossario": [],
        "referencias": [],
        "auditoria": {
            "tem_ficha": False,
            "tem_situacao_problema": False,
            "tem_descricao_dua": False,
            "qtd_questoes": 0,
            "qtd_respostas": 0,
            "alertas": [],
        },
    }

    in_header_zone = True
    top_lines = []
    current_mode = "conteudo"
    current_submode = None  # usado dentro de seções combinadas (ex.: quiz->gabarito, glossario->referencias)
    current_section_title = "Introdução"
    quiz_buffer = []
    gabarito_buffer = []
    quiz_from_table = []
    gabarito_from_table = []
    pending_table_caption = None

    for block in iter_block_items(doc):
        if isinstance(block, Paragraph):
            text = clean_text(block.text)
            if not text:
                continue

            h_level = get_heading_level(block)
            text_n = norm(text)

            # Detecta primeiro Heading 1 real (saindo da zona de capa/ficha)
            if h_level == 1:
                if text_n == "sumario":
                    current_mode = "sumario"
                    current_submode = None
                    continue
                in_header_zone = False
                pending_table_caption = None
                current_section_title = text
                current_mode = classify_h1_section(text)
                current_submode = None

                # Detecta situação-problema em título (ex.: Aula 25 "2. O Problema Real...")
                if "situacao-problema" in text_n or "problema real:" in text_n:
                    aula_data["auditoria"]["tem_situacao_problema"] = True

                # Adiciona heading principal nos blocos para seções de conteúdo/autoavaliação/síntese
                if current_mode in ("conteudo", "autoavaliacao", "mista_final"):
                    aula_data["blocos"].append(
                        {
                            "tipo": "heading",
                            "nivel": 2,
                            "texto": text,
                        }
                    )
                continue

            # Zona de cabeçalho antes do primeiro Heading 1
            if in_header_zone:
                top_lines.append(text)
                continue

            if current_mode == "sumario":
                continue

            # Subtítulos (Heading 2 / Heading 3)
            if h_level in (2, 3):
                pending_table_caption = None
                if "situacao-problema" in text_n or "situacao problema" in text_n:
                    aula_data["auditoria"]["tem_situacao_problema"] = True
                if has_dua_signal(text):
                    aula_data["auditoria"]["tem_descricao_dua"] = True

                # Transições de submodo em seções combinadas
                if current_mode == "quiz" and "gabarito" in text_n:
                    current_submode = "gabarito"
                    continue
                if current_mode in ("glossario_ref", "glossario", "mista_final", "autoavaliacao"):
                    if "referencia" in text_n:
                        current_submode = "referencias"
                        continue
                    if "glossario" in text_n:
                        current_submode = "glossario"
                        continue
                    if "autoavaliacao" in text_n:
                        current_submode = "autoavaliacao"
                        continue

                if is_visual_resource_title(text):
                    aula_data["blocos"].append(
                        {
                            "tipo": "recurso-visual",
                            "secao": current_section_title,
                            "titulo": text,
                            "detalhes": [],
                        }
                    )
                    continue

                if current_mode in ("conteudo", "autoavaliacao", "mista_final"):
                    aula_data["blocos"].append(
                        {
                            "tipo": "heading",
                            "nivel": h_level + 1,
                            "texto": text,
                        }
                    )
                continue

            # Parágrafos de legenda de tabela/quadro
            if re.match(r"^(?:Tabela|Quadro)\s+\d+\s*[—–\-:]", text, re.IGNORECASE):
                pending_table_caption = text
                continue

            # Parágrafos que trocam submodo para Referências dentro de seção combinada
            if current_mode in ("glossario_ref", "glossario", "mista_final") and re.match(
                r"^refer[eê]ncias?\b", text, re.IGNORECASE
            ) and len(text) < 80:
                current_submode = "referencias"
                continue

            # Parágrafos dentro de Quiz / Gabarito
            if current_mode == "quiz":
                if current_submode == "gabarito":
                    gabarito_buffer.append(text)
                else:
                    if not re.match(r"^(?:Fonte:|Resolva|Responda|Os exerc[ií]cios|As quest[oõ]es)", text, re.IGNORECASE):
                        quiz_buffer.append(text)
                continue

            if current_mode == "gabarito":
                if not re.match(r"^(?:Confira|Fonte:)", text, re.IGNORECASE):
                    gabarito_buffer.append(text)
                continue

            # Parágrafos dentro de Referências
            if current_mode == "referencias" or current_submode == "referencias":
                if not re.match(
                    r"^(?:Fonte:|Material complementar|Pr[óo]ximo passo|Atividade de consolida)",
                    text,
                    re.IGNORECASE,
                ):
                    aula_data["referencias"].append(text)
                continue

            # Parágrafos dentro de Glossário (ex.: bullet list "Termo: Definição")
            if current_mode == "glossario" or current_submode == "glossario" or (
                current_mode == "glossario_ref" and current_submode is None
            ):
                if re.match(r"^(?:Fonte:|Guarde este gloss)", text, re.IGNORECASE):
                    continue
                if ":" in text and not text.endswith("?"):
                    t_key, t_def = text.split(":", 1)
                    if 1 <= len(t_key.strip()) <= 65 and len(t_def.strip()) >= 10:
                        aula_data["glossario"].append(
                            {"termo": t_key.strip(" •-"), "definicao": t_def.strip()}
                        )
                        continue
                continue

            # Parágrafos dentro de Autoavaliação / Mista Final
            if current_mode in ("autoavaliacao", "mista_final") and current_submode in (None, "autoavaliacao"):
                st_l = (block.style.name or "").lower() if block.style else ""
                if "?" in text or "list" in st_l or re.match(r"^(?:\[\s*\]|☐|•|\d+[\.\)])\s*", text):
                    if not re.match(r"^(?:Antes de|Reserve|Confira|Marque|Ao concluir)", text, re.IGNORECASE):
                        aula_data["autoavaliacao"].append(re.sub(r"^(?:\[\s*\]|☐|•)\s*", "", text).strip())
                        continue
                # Se for síntese textual normal, mantém no fluxo de blocos
                if is_visual_resource_title(text):
                    aula_data["blocos"].append(
                        {
                            "tipo": "recurso-visual",
                            "secao": current_section_title,
                            "titulo": text,
                            "detalhes": [],
                        }
                    )
                    if has_dua_signal(text):
                        aula_data["auditoria"]["tem_descricao_dua"] = True
                    continue

            # Detecta parágrafos de recurso visual no conteúdo geral
            if is_visual_resource_title(text) and len(text) < 240:
                # Se for legenda "Figura N — ... Fonte: ..." logo após um recurso-visual, anexa como detalhe em vez de duplicar
                if (
                    re.match(r"^Figura\s+\d+\s*[—–\-:]", text, re.IGNORECASE)
                    and "fonte:" in text_n
                    and aula_data["blocos"]
                    and aula_data["blocos"][-1]["tipo"] == "recurso-visual"
                ):
                    aula_data["blocos"][-1]["detalhes"].append(text)
                    continue
                aula_data["blocos"].append(
                    {
                        "tipo": "recurso-visual",
                        "secao": current_section_title,
                        "titulo": text,
                        "detalhes": [],
                    }
                )
                if has_dua_signal(text):
                    aula_data["auditoria"]["tem_descricao_dua"] = True
                continue

            # Anexa detalhes a um recurso-visual imediatamente anterior
            if (
                aula_data["blocos"]
                and aula_data["blocos"][-1]["tipo"] == "recurso-visual"
                and any(text_n.startswith(p) for p in VISUAL_CONTINUATION_PREFIXES)
            ):
                aula_data["blocos"][-1]["detalhes"].append(text)
                if has_dua_signal(text):
                    aula_data["auditoria"]["tem_descricao_dua"] = True
                continue

            if "situacao-problema" in text_n:
                aula_data["auditoria"]["tem_situacao_problema"] = True
            if has_dua_signal(text):
                aula_data["auditoria"]["tem_descricao_dua"] = True

            # Parágrafos iniciados com rótulo de box (ex.: "[CONCEITO-CHAVE] ...")
            box_type, box_label = detect_box_type(text)
            if box_type and (text.startswith("[") or re.match(r"^[A-ZÀ-Ý\s\-]{5,}\s*[—–:]", text)):
                if box_type == "situacao-problema":
                    aula_data["auditoria"]["tem_situacao_problema"] = True
                if box_type in ("descricao-dua", "acessibilidade-dua"):
                    aula_data["auditoria"]["tem_descricao_dua"] = True
                aula_data["blocos"].append(
                    {
                        "tipo": "box",
                        "variante": box_type,
                        "rotulo": box_label,
                        "secao": current_section_title,
                        "conteudo": text,
                    }
                )
                continue

            aula_data["blocos"].append(
                {
                    "tipo": "paragrafo",
                    "secao": current_section_title,
                    "texto": text,
                }
            )

        elif isinstance(block, Table):
            matrix = extract_table_matrix(block)
            if not matrix:
                continue

            first_cell = matrix[0][0]
            is_1x1 = len(matrix) == 1 and len(matrix[0]) == 1

            # Na zona de cabeçalho: captura banner de título ou Ficha Curricular
            if in_header_zone:
                if looks_like_ficha_table(block, matrix) and not aula_data["auditoria"]["tem_ficha"]:
                    aula_data["ficha_tecnica"] = parse_ficha_table(block, matrix)
                    aula_data["auditoria"]["tem_ficha"] = bool(aula_data["ficha_tecnica"])
                    pending_table_caption = None
                    continue

                if is_1x1:
                    cell_paras = get_cell_paragraphs(block.rows[0].cells[0])
                    if is_institutional_cover_text(first_cell):
                        top_lines.extend(cell_paras)
                        continue
                    # Boxes introdutórios antes do Heading 1 (ex.: ORIENTAÇÕES AO ESTUDANTE, IMPORTANTE)
                    box_type, box_label = detect_box_type(first_cell)
                    if box_type:
                        aula_data["blocos"].append(
                            {
                                "tipo": "box",
                                "variante": box_type,
                                "rotulo": box_label,
                                "secao": "Introdução",
                                "conteudo": first_cell,
                            }
                        )
                        continue
                    top_lines.extend(cell_paras)
                    continue

            # Ficha curricular que eventualmente apareça logo após o Sumário
            if not aula_data["auditoria"]["tem_ficha"] and looks_like_ficha_table(block, matrix):
                aula_data["ficha_tecnica"] = parse_ficha_table(block, matrix)
                aula_data["auditoria"]["tem_ficha"] = bool(aula_data["ficha_tecnica"])
                pending_table_caption = None
                continue

            # Tabelas dentro de Quiz / Gabarito
            if current_mode in ("quiz", "gabarito"):
                if is_1x1 and is_gabarito_box(first_cell):
                    cell_paras = get_cell_paragraphs(block.rows[0].cells[0])
                    gabarito_buffer.extend(cell_paras)
                    pending_table_caption = None
                    continue
                if current_mode == "quiz" and current_submode == "gabarito":
                    gabarito_from_table.extend(parse_gabarito_table(matrix))
                    pending_table_caption = None
                    continue
                if current_mode == "quiz" and not is_1x1:
                    # Tabela de exercícios graduados (ex.: Aulas 30, 36, 37)
                    h0_n = norm(matrix[0][0])
                    if any(k in h0_n for k in ["tipo", "questao", "nivel", "categoria"]):
                        quiz_from_table.extend(parse_quiz_table(matrix))
                        pending_table_caption = None
                        continue

            # Tabela de Autoavaliação (checklist)
            if is_autoavaliacao_table(matrix):
                for row in matrix[1:]:
                    criterio = row[0].strip()
                    if criterio:
                        aula_data["autoavaliacao"].append(criterio)
                pending_table_caption = None
                continue

            # Tabela de Glossário
            if is_glossario_table(matrix) and (
                current_mode in ("glossario", "glossario_ref", "mista_final")
                or current_submode == "glossario"
                or (pending_table_caption and "glossario" in norm(pending_table_caption))
            ):
                for row in matrix[1:]:
                    if len(row) >= 2 and row[0].strip():
                        aula_data["glossario"].append({"termo": row[0].strip(), "definicao": row[1].strip()})
                pending_table_caption = None
                continue

            # Tabelas 1x1 no corpo da aula: Boxes, Recursos Visuais ou DUA
            if is_1x1:
                cell_paras = get_cell_paragraphs(block.rows[0].cells[0])
                cell_text = first_cell

                if is_institutional_cover_text(cell_text) and len(aula_data["blocos"]) < 2:
                    top_lines.extend(cell_paras)
                    continue

                if has_dua_signal(cell_text):
                    aula_data["auditoria"]["tem_descricao_dua"] = True

                # 1. Verifica se é caixa de recurso visual (Infográfico, Ilustração, Mapa Conceitual, Fluxograma, Figura, Síntese Visual)
                # Inclui casos como "DESCRIÇÃO TEXTUAL DETALHADA E CONTEXTUALIZADA — INFOGRÁFICO / ILUSTRAÇÃO / MAPA CONCEITUAL / FLUXOGRAMA"
                cell_head_n = norm(cell_text[:180])
                is_dua_visual = (
                    "descricao textual" in cell_head_n
                    and any(
                        k in cell_head_n
                        for k in ("infografico", "ilustracao", "mapa conceitual", "fluxograma", "sintese visual")
                    )
                    and not re.search(r"\b(?:tabela|quadro)\s+\d+", cell_head_n)
                )
                if is_visual_resource_title(cell_text) or is_dua_visual:
                    titulo_rv = cell_paras[0] if cell_paras else cell_text[:120]
                    detalhes_rv = cell_paras[1:] if len(cell_paras) > 1 else []
                    # Se o bloco anterior já era um recurso-visual vazio com título similar, preenche-o!
                    if (
                        aula_data["blocos"]
                        and aula_data["blocos"][-1]["tipo"] == "recurso-visual"
                        and not aula_data["blocos"][-1]["detalhes"]
                    ):
                        aula_data["blocos"][-1]["detalhes"] = cell_paras
                    else:
                        aula_data["blocos"].append(
                            {
                                "tipo": "recurso-visual",
                                "secao": current_section_title,
                                "titulo": titulo_rv,
                                "detalhes": detalhes_rv,
                            }
                        )
                    aula_data["auditoria"]["tem_descricao_dua"] = True
                    pending_table_caption = None
                    continue

                # 2. Verifica se é continuação descritiva de um recurso-visual (ex.: "Título: ...", "Estrutura visual: ...")
                if (
                    aula_data["blocos"]
                    and aula_data["blocos"][-1]["tipo"] == "recurso-visual"
                    and (
                        not aula_data["blocos"][-1]["detalhes"]
                        or any(norm(cell_text).startswith(p) for p in VISUAL_CONTINUATION_PREFIXES)
                    )
                ):
                    aula_data["blocos"][-1]["detalhes"].extend(cell_paras)
                    aula_data["auditoria"]["tem_descricao_dua"] = True
                    pending_table_caption = None
                    continue

                if any(norm(cell_text).startswith(p) for p in VISUAL_CONTINUATION_PREFIXES):
                    aula_data["blocos"].append(
                        {
                            "tipo": "recurso-visual",
                            "secao": current_section_title,
                            "titulo": pending_table_caption or "Recurso Visual (Descrição Textual DUA)",
                            "detalhes": cell_paras,
                        }
                    )
                    aula_data["auditoria"]["tem_descricao_dua"] = True
                    pending_table_caption = None
                    continue

                # 3. Verifica boxes pedagógicos padronizados
                box_type, box_label = detect_box_type(cell_text)
                if box_type:
                    if box_type == "situacao-problema":
                        aula_data["auditoria"]["tem_situacao_problema"] = True
                    if box_type in ("descricao-dua", "acessibilidade-dua"):
                        aula_data["auditoria"]["tem_descricao_dua"] = True
                    aula_data["blocos"].append(
                        {
                            "tipo": "box",
                            "variante": box_type,
                            "rotulo": box_label,
                            "secao": current_section_title,
                            "conteudo": cell_text,
                        }
                    )
                    pending_table_caption = None
                    continue

                # 4. Qualquer outra caixa 1x1 no corpo vira box genérico informativo (nunca "Tabela de Dados")
                aula_data["blocos"].append(
                    {
                        "tipo": "box",
                        "variante": "destaque",
                        "rotulo": pending_table_caption or "DESTAQUE",
                        "secao": current_section_title,
                        "conteudo": cell_text,
                    }
                )
                pending_table_caption = None
                continue

            # Tabela de dados estruturada (multi-linha / multi-coluna)
            aula_data["blocos"].append(
                {
                    "tipo": "tabela",
                    "secao": current_section_title,
                    "legenda": pending_table_caption or "Quadro de Dados",
                    "cabecalho": matrix[0],
                    "linhas": matrix[1:],
                }
            )
            pending_table_caption = None

    # Finalização: título limpo, quiz e gabarito
    aula_data["titulo"] = extract_clean_title(top_lines, aula_data["ficha_tecnica"], fallback_order)

    parsed_quiz = parse_quiz_or_gabarito_items(quiz_buffer)
    aula_data["quiz"] = quiz_from_table if (quiz_from_table and len(quiz_from_table) >= len(parsed_quiz)) else parsed_quiz

    parsed_gab = parse_quiz_or_gabarito_items(gabarito_buffer)
    aula_data["gabarito"] = gabarito_from_table if (gabarito_from_table and len(gabarito_from_table) >= len(parsed_gab)) else parsed_gab

    # Auditoria
    aud = aula_data["auditoria"]
    aud["qtd_questoes"] = len(aula_data["quiz"])
    aud["qtd_respostas"] = len(aula_data["gabarito"])

    if not aud["tem_ficha"]:
        aud["alertas"].append("Ficha Curricular não detectada no topo.")
    if not aud["tem_situacao_problema"]:
        aud["alertas"].append("Box 'SITUAÇÃO-PROBLEMA' não encontrado.")
    if not aud["tem_descricao_dua"]:
        aud["alertas"].append("Nenhuma 'DESCRIÇÃO TEXTUAL DETALHADA (DUA)' detectada.")
    if aud["qtd_questoes"] == 0:
        aud["alertas"].append("Nenhuma questão de Quiz extraída.")
    elif aud["qtd_questoes"] != aud["qtd_respostas"]:
        aud["alertas"].append(
            f"Divergência entre questões ({aud['qtd_questoes']}) e gabarito ({aud['qtd_respostas']})."
        )

    return aula_data


def canonicalize_referencia(ref: str) -> str:
    r = clean_text(ref)
    rn = norm(r)

    # Ignora eventuais anotações pós-aula que não sejam referências bibliográficas
    if any(
        rn.startswith(p)
        for p in ("material complementar", "proximo passo", "atividade de consolidacao", "fonte:")
    ):
        return ""

    # Unifica variações redacionais do mesmo documento oficial/curricular
    if "curriculo" in rn and "introducao a inteligencia artificial" in rn and ("2.0" in rn or "v2.0" in rn):
        return (
            "EEEP PROFª. MARIA DE JESUS RODRIGUES ALVES. Currículo de Componente Curricular — "
            "Ensino Médio Integrado: Introdução à Inteligência Artificial. Versão 2.0. "
            "Coordenação do Curso Técnico, 09/12/2026."
        )
    if "diretrizes institucionais para planejamento, producao e avaliacao de materiais didaticos" in rn:
        return (
            "EEEP PROFª. MARIA DE JESUS RODRIGUES ALVES. Diretrizes Institucionais para Planejamento, "
            "Produção e Avaliação de Materiais Didáticos — EPT/Ensino Médio Integrado. Versão 1.0. "
            "Coordenação do Curso Técnico, 02/01/2027."
        )
    if rn.startswith("prompt institucional") and "curriculo" in rn:
        return (
            "PROMPT INSTITUCIONAL — ELABORAÇÃO DO CURRÍCULO DA DISCIPLINA "
            "(Introdução à Inteligência Artificial). Documento orientador institucional."
        )
    return r


def consolidate_referencias(all_refs: list) -> list:
    seen = {}
    for raw in all_refs:
        canon = canonicalize_referencia(raw)
        if not canon:
            continue
        key = re.sub(r"[^a-z0-9]+", " ", norm(canon)).strip()
        if key not in seen or len(canon) > len(seen[key]):
            seen[key] = canon
    return sorted(seen.values(), key=lambda s: norm(s))


def attach_visual_media(disc_id: str, aula_order: int, parsed: dict) -> None:
    media_dir = PUBLIC_MEDIA_DIR / disc_id
    if not media_dir.exists():
        return
    rv_idx = 0
    box_idx = 0
    for bloco in parsed.get("blocos", []):
        btipo = bloco.get("tipo")
        if btipo == "recurso-visual":
            rv_idx += 1
            stem = f"aula-{aula_order:02d}-rv-{rv_idx:02d}"
            for ext in (".webp", ".png", ".jpg", ".jpeg", ".svg"):
                candidate = media_dir / f"{stem}{ext}"
                if candidate.exists():
                    bloco["midia"] = f"./media/{disc_id}/{stem}{ext}"
                    break
        elif btipo == "box":
            box_idx += 1
            stem = f"aula-{aula_order:02d}-box-{box_idx:02d}"
            for ext in (".webp", ".png", ".jpg", ".jpeg", ".svg"):
                candidate = media_dir / f"{stem}{ext}"
                if candidate.exists():
                    bloco["midia"] = f"./media/{disc_id}/{stem}{ext}"
                    break


def find_modulo_for_aula(curso_meta: dict, order: int):
    for mod in curso_meta.get("modulos", []):
        ini = mod.get("aula_inicio")
        fim = mod.get("aula_fim")
        if ini is not None and fim is not None and ini <= order <= fim:
            return mod
    return None


def main():
    OUTPUT_CONTENT_DIR.mkdir(parents=True, exist_ok=True)
    catalogo = {"disciplinas": []}
    report_lines = [
        "# Relatório de Auditoria e Ingestão Curricular — EPTech",
        "",
        "**Autoria:** Prof. Raimundo Nonato de Sousa  ",
        "**Design System:** Tech Education 3.0",
        "",
    ]

    if not DISCIPLINAS_DIR.exists():
        print(f"Pasta não encontrada: {DISCIPLINAS_DIR}")
        return

    for disc_dir in sorted(DISCIPLINAS_DIR.iterdir()):
        if not disc_dir.is_dir():
            continue

        curso_meta_path = disc_dir / "curso.json"
        aulas_dir = disc_dir / "aulas-docx"

        if not aulas_dir.exists():
            continue

        curso_meta = {
            "id": disc_dir.name,
            "titulo": disc_dir.name,
            "autor": AUTORIA_PADRAO,
        }
        if curso_meta_path.exists():
            curso_meta = json.loads(curso_meta_path.read_text(encoding="utf-8"))

        disc_out_dir = OUTPUT_CONTENT_DIR / disc_dir.name
        disc_out_dir.mkdir(parents=True, exist_ok=True)

        docx_files = sorted([f for f in aulas_dir.glob("*.docx") if not f.name.startswith("~$")])
        total_ok = 0
        table_rows = []
        aulas_index = []
        parsed_aulas = []
        all_disc_refs = []

        for idx, docx_file in enumerate(docx_files, start=1):
            mod_info = find_modulo_for_aula(curso_meta, idx)
            parsed = parse_aula_docx(docx_file, idx, mod_info)
            all_disc_refs.extend(parsed["referencias"])
            parsed_aulas.append((idx, docx_file, parsed))

        # Consolida todas as referências únicas na última aula da disciplina e remove das anteriores
        consolidated_refs = consolidate_referencias(all_disc_refs)
        last_idx = len(parsed_aulas)

        for idx, docx_file, parsed in parsed_aulas:
            parsed["referencias"] = consolidated_refs if idx == last_idx else []
            attach_visual_media(disc_dir.name, idx, parsed)
            out_json = disc_out_dir / f"aula-{idx:02d}.json"
            out_json.write_text(json.dumps(parsed, ensure_ascii=False, indent=2), encoding="utf-8")

            aud = parsed["auditoria"]
            is_ok = not aud["alertas"]
            if is_ok:
                total_ok += 1
            status = "OK" if is_ok else "ALERTA: " + "; ".join(aud["alertas"])
            dua_flag = "Sim" if aud["tem_descricao_dua"] else "Não"
            ficha_flag = "Sim" if aud["tem_ficha"] else "Não"

            table_rows.append(
                f"| {idx:02d} | `{docx_file.name}` | {parsed['titulo'][:52]} | "
                f"{ficha_flag} | {aud['qtd_questoes']}/{aud['qtd_respostas']} | {dua_flag} | {status} |"
            )

            aulas_index.append(
                {
                    "ordem": idx,
                    "slug": f"aula-{idx:02d}",
                    "titulo": parsed["titulo"],
                    "modulo": parsed["modulo"],
                    "modulo_titulo": parsed["modulo_titulo"],
                    "ficha_tecnica": parsed["ficha_tecnica"],
                    "qtd_questoes": aud["qtd_questoes"],
                }
            )

        report_lines.append(f"## Disciplina: {curso_meta.get('titulo')} (`{disc_dir.name}`)")
        report_lines.append(f"- Total de arquivos `.docx` encontrados: **{len(docx_files)}**")
        report_lines.append(f"- Conformidade geral: **{total_ok}/{len(docx_files)} OK**")
        report_lines.append("")
        report_lines.append("| Ordem | Arquivo | Título Extraído | Ficha | Quiz/Gab | DUA | Status / Alertas |")
        report_lines.append("| :---: | :--- | :--- | :---: | :---: | :---: | :--- |")
        report_lines.extend(table_rows)
        report_lines.append("")

        curso_meta["aulas"] = aulas_index
        (disc_out_dir / "index.json").write_text(
            json.dumps(curso_meta, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        catalogo["disciplinas"].append(
            {
                "id": curso_meta.get("id", disc_dir.name),
                "titulo": curso_meta.get("titulo"),
                "curso": curso_meta.get("curso", ""),
                "total_aulas": len(aulas_index),
                "cor_destaque": curso_meta.get("cor_destaque", "#008241"),
            }
        )

    (OUTPUT_CONTENT_DIR / "catalogo.json").write_text(
        json.dumps(catalogo, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    AUDIT_REPORT_PATH.write_text("\n".join(report_lines), encoding="utf-8")
    print(f"Concluído! Catálogo salvo em {OUTPUT_CONTENT_DIR} e relatório em {AUDIT_REPORT_PATH}.")


if __name__ == "__main__":
    main()

# Padrão Arquitetural, Editorial e de Replicação de Disciplinas — EPTech

**Versão:** 1.0  
**Design System:** Tech Education 3.0  
**Autoria:** Prof. Raimundo Nonato de Sousa  
- Especialista em Docência para a Educação Profissional e Tecnológica  
- Especialista em Tecnologias Educacionais para a Educação Básica  
- Bacharel em Sistemas de Informação  

> *Iniciativa educacional independente para o Ensino Técnico Profissionalizante.*

Este documento registra todas as decisões arquiteturais, editoriais, visuais, de acessibilidade e de deploy consolidadas na construção da disciplina piloto **Introdução à Inteligência Artificial (`introdia`)**, servindo como **guia oficial de replicação** para qualquer nova disciplina do portal **EPTech** (ex.: *Inteligência Artificial Aplicada*, *Lógica de Programação*, *Banco de Dados*, etc.).

---

## 1. Princípios e Decisões Institucionais

1. **Iniciativa Autoral Independente:**
   - O portal **não utiliza** brasões, selos ou logotipos governamentais na interface web.
   - Os créditos autorais do **Prof. Raimundo Nonato de Sousa** (com as três titulações) aparecem com destaque na Home, de forma discreta no cabeçalho e rodapé de todas as aulas e obrigatoriamente no cabeçalho/rodapé do modo de impressão A4.
   - Cabeçalhos governamentais presentes nos arquivos `.docx` de origem são filtrados automaticamente pelo parser durante a ingestão para JSON.
2. **Acessibilidade Obrigatória (WCAG 2.2 AA / DUA):**
   - Nenhuma informação pedagógica depende exclusivamente de cor: todos os boxes e diagramas combinam **cor + ícone + rótulo textual explícito**.
   - Todo recurso visual preserva sua **Descrição Textual Detalhada (DUA)** em acordeão acessível, que se expande automaticamente na impressão A4.

---

## 2. Convenção de Diretórios para Novas Disciplinas

Cada disciplina recebe um identificador curto (`<id>`, em minúsculas sem acentos, ex.: `introdia`, `ia-aplicada`, `bd1`):

```text
EPTech/
├── disciplinas/
│   └── <id>/
│       ├── curso.json                 # Metadados, módulos e carga horária
│       └── aulas-docx/                # Guias originais em Word (01-...docx a NN-...docx)
├── public/
│   └── media/
│       └── <id>/                      # Ativos visuais (SVG e ilustrações JPG/WebP)
│           ├── aula-01-rv-01.svg
│           ├── aula-01-rv-02.svg
│           └── aula-01-rv-03.jpg
├── src/
│   └── content/
│       ├── catalogo.json              # Gerado automaticamente pelo pipeline
│       └── <id>/
│           ├── index.json             # Metadados + índice das aulas (gerado)
│           └── aula-01.json ...       # Conteúdo estruturado de cada aula (gerado)
└── audit-report.md                    # Relatório de conformidade (gerado)
```

### Estrutura obrigatória de `disciplinas/<id>/curso.json`

Os módulos em `curso.json` devem refletir exatamente a divisão dos guias das aulas, incluindo `aula_inicio` e `aula_fim` para agrupamento automático na Sidebar e na Home:

```json
{
  "id": "<id>",
  "slug": "slug-da-disciplina",
  "titulo": "Nome Completo da Disciplina",
  "curso": "Ensino Técnico Profissionalizante (Informática)",
  "natureza": "Iniciativa Autoral e Independente de Apoio ao Ensino Técnico",
  "autor": {
    "nome": "Prof. Raimundo Nonato de Sousa",
    "titulacoes": [
      "Especialista em Docência para a Educação Profissional e Tecnológica",
      "Especialista em Tecnologias Educacionais para a Educação Básica",
      "Bacharel em Sistemas de Informação"
    ],
    "ano": "2026/2027"
  },
  "carga_horaria_total": "40 horas (40 aulas de 50 min)",
  "total_aulas": 40,
  "versao_curriculo": "2.0",
  "design_system": "Tech Education 3.0",
  "descricao": "Resumo objetivo da disciplina.",
  "cor_destaque": "#008241",
  "icone": "cpu",
  "modulos": [
    {
      "numero": 1,
      "titulo": "Título do Módulo 1",
      "semanas": "Semanas 01–02 · Aulas 01–04",
      "aula_inicio": 1,
      "aula_fim": 4
    }
  ]
}
```

---

## 3. Decisões do Pipeline de Ingestão (`scripts/build_curriculum.py`)

O script `scripts/build_curriculum.py` converte todos os `.docx` em JSONs estruturados com as seguintes regras fixas:

1. **Detecção Semântica de Seções (sem número fixo):**
   - As seções especiais (**Autoavaliação**, **Exercícios / Quiz**, **Gabarito**, **Glossário** e **Referências**) são identificadas pelos estilos nativos do Word (`Heading 1`, `Heading 2`, `Heading 3`) e pelo texto do título, nunca por numeração rígida.
   - Questões numeradas no corpo do Quiz jamais são promovidas a `heading`.
2. **Limpeza de Títulos:**
   - Todos os títulos são normalizados no padrão `Aula XX: Nome do Tema`, removendo prefixos de guia, cabeçalhos governamentais e subtítulos redundantes.
3. **Ficha Curricular Flexível:**
   - Detectada no topo da aula tanto em tabelas 2 colunas (com ou sem linha de cabeçalho `"Campo Curricular"`), quanto em tabelas `Chave: Valor` (2×2) ou caixas 1×1 iniciadas por `FICHA DE IDENTIFICAÇÃO`.
4. **Pareamento 1:1 de Quiz e Gabarito:**
   - Suporta questões em listas numeradas (`1.`, `Questão 1`, `Q1`), alternativas `a)`–`d)`, tabelas de exercícios graduados (Tipos A a F), gabaritos em seção separada, gabaritos em caixas 1×1 `[GABARITO COMENTADO]`, listas com `Tipo A:` e tabelas de gabarito.
5. **Classificação Semântica de Caixas e DUA:**
   - Suporta rótulos com ou sem `[colchetes]` para todas as variantes (`situacao-problema`, `conceito-chave`, `erros-frequentes`, `atencao`, `conexao-interdisciplinar`, `sustentabilidade`, `dica-profissional`, `desafio`, `etica`, `curiosidade`, `missao-pos-aula`, `sintese`, `estudo-caso`, `acessibilidade-dua`, `descricao-dua`).
   - Nenhuma tabela 1×1 cai como `"Tabela de Dados"`.
6. **Consolidação de Referências na Última Aula:**
   - Todas as referências encontradas ao longo das aulas da disciplina são filtradas (removendo anotações pós-aula), unificadas contra variações redacionais, deduplicadas e ordenadas alfabeticamente (padrão ABNT).
   - A lista consolidada é gravada **exclusivamente na última aula da disciplina** (ex.: `aula-40.json`), enquanto as aulas `01` a `N-1` mantêm `"referencias": []` (ocultando automaticamente a seção e o item no sumário).
7. **Vinculação Automática de Mídia Visual:**
   - A função `attach_visual_media()` verifica `public/media/<id>/aula-XX-rv-YY.{svg,webp,png,jpg,jpeg}` (nessa ordem de prioridade) e preenche automaticamente `"midia": "./media/<id>/<arquivo>"` no respectivo bloco `recurso-visual`.
   - Reexecutar `python scripts/build_curriculum.py` **preserva integralmente** todos os ativos visuais já produzidos.
8. **Critério de Aprovação (Gate de Qualidade):**
   - Só avançar para build/publicação quando `audit-report.md` atingir **100% OK** (todas as aulas com Ficha, Situação-Problema, DUA e pareamento exato Quiz/Gabarito).

---

## 4. Padrão Híbrido de Recursos Visuais (SVG + Ilustrações IA)

Decisão adotada para máxima legibilidade, desempenho no GitHub Pages e qualidade de impressão A4:

### 4.1. Infográficos, Mapas Conceituais e Fluxogramas → **SVG Vetorial**
- **Arquivo:** `public/media/<id>/aula-XX-rv-YY.svg`
- **Por quê:** contêm muitos rótulos técnicos em português, setas e percentuais. SVG garante **zero distorção de texto**, tamanho reduzido (`5–15 KB`), carregamento instantâneo e **nitidez vetorial infinita na impressão A4**.
- **Padrões de design:**
  - `viewBox="0 0 960 390"` (linhas do tempo de 50 min) ou `0 0 960 440`–`490` (trilhas, quadros comparativos, fluxogramas).
  - Paleta Tech Education 3.0: fundo `#F8FAFC`, cabeçalho `#0F172A`, ardósia `#465564`, verde institucional `#008241`, verde-água `#0F766E`, azul `#2563EB`, âmbar `#B45309`.
  - Tipografia: `Kanit` (títulos), `Inter` (corpo) e `JetBrains Mono` (badges/percentuais).
  - Acessibilidade SVG: incluir sempre `role="img"`, `<title>` e `<desc>`, além de rótulos textuais explícitos (`SIM`/`NÃO`, minutos, porcentagens).

### 4.2. Ilustrações de Cenas Educativas → **Imagens Geradas por IA (JPG/WebP)**
- **Arquivo:** `public/media/<id>/aula-XX-rv-YY.jpg` (ou `.webp`)
- **Por quê:** cenas com pessoas, ambientes escolares, objetos cotidianos e metáforas visuais ganham riqueza didática em ilustração editorial.
- **Regras obrigatórias de geração (alinhadas à Aula 23):**
  1. **Proporção:** `16:9` widescreen.
  2. **Estilo:** flat editorial técnico moderno (padrão Alura / Stripe Docs), contornos nítidos em ardósia escuro `#0F172A`, alto contraste compatível inclusive com impressão P&B.
  3. **ZERO texto embutido:** proibir estritamente palavras, letras ou números dentro da imagem gerada (evitando texto distorcido).
  4. **Legendas acessíveis em HTML:** o componente `VisualResourceCard.tsx` renderiza automaticamente etiquetas legíveis em português abaixo da imagem (`Painel Esquerdo` / `Painel Direito` ou `Faixas 01–03`) extraídas da descrição DUA.
  5. **Revisão visual obrigatória:** inspecionar cada imagem gerada antes de copiá-la para `public/media/<id>/`, verificando diversidade, contexto escolar brasileiro realista e ausência de artefatos.

### 4.3. Estratégia de Produção em Escala
- Produzir sempre por **lotes modulares**, iniciando pelo **Módulo 1 como piloto** para validação de estilo visual antes de escalar para os módulos subsequentes.
- Enquanto um módulo ainda não possui mídia em `public/media/<id>/`, `VisualResourceCard.tsx` exibe automaticamente o fallback diagramático estruturado (barras proporcionais, quadros comparativos ou fluxo em etapas) + acordeão DUA.

---

## 5. Padrão de Frontend, Design System e Impressão A4

### 5.1. Stack e Tokens Tech Education 3.0
- **Stack:** Vite + React 18 + TypeScript + Tailwind CSS 3 + Lucide Icons.
- **Fontes (Google Fonts):** `Kanit` (H1–H3), `Inter` (corpo `#334155`, `leading-relaxed`), `JetBrains Mono` (badges, métricas, código).
- **Tokens Semânticos de Boxes (`src/components/PedagogicalBox.tsx`):**
  - `situacao-problema` / `conceito-chave`: Azul `#2563EB` / `#EFF6FF`
  - `erros-frequentes` / `atencao`: Âmbar `#B45309` / `#FFFBEB`
  - `conexao-interdisciplinar` / `sustentabilidade` / `acessibilidade-dua`: Verde-Água `#0F766E` / `#F0FDFA`
  - `dica-profissional` / `sintese`: Verde `#008241` / `#ECFDF5`
  - `desafio` / `missao-pos-aula`: Violeta `#7C3AED` / `#F5F3FF`
  - `etica` / `curiosidade` / `estudo-caso`: Índigo `#4F46E5` / `#EEF2FF`
  - `descricao-dua`: Acordeão DUA dedicado com ícone `Accessibility`.

### 5.2. Interatividade e Persistência (`localStorage`)
Todas as chaves usam o prefixo `eptech:v1:` isoladas por `<disciplinaId>` (`src/lib/storage.ts`):
- Progresso de aulas concluídas: `eptech:v1:completed:<disciplinaId>`
- Última aula visitada ("Continuar de onde parei"): `eptech:v1:lastLesson:<disciplinaId>`
- Autoavaliação por aula: `eptech:v1:autoaval:<disciplinaId>:<slug>`
- Tema claro/escuro: `eptech:v1:theme`

### 5.3. Impressão A4 (`src/index.css`)
- `@page { size: A4 portrait; margin: 22mm 20mm 22mm 20mm; }`
- Oculta sidebars, topbar, busca e botões (`.no-print`).
- Força modo claro de alto contraste mesmo com Dark Mode ativo.
- Evita quebras no meio de boxes, tabelas, recursos visuais e questões (`.print-avoid-break`).
- Expande automaticamente todos os gabaritos comentados e descrições DUA (`.print-expand`).
- Exibe cabeçalho e rodapé com os créditos autorais completos (`.print-only` + `AuthorBadge`).

---

## 6. Checklist para Replicar em uma Nova Disciplina

1. **Criar diretório e metadados:**
   - Criar `disciplinas/<nova-id>/curso.json` (com os módulos e `aula_inicio`/`aula_fim`).
   - Inserir os arquivos `.docx` numerados em `disciplinas/<nova-id>/aulas-docx/`.
2. **Executar ingestão e auditoria:**
   ```bash
   python scripts/build_curriculum.py
   ```
   - Conferir `audit-report.md` e garantir **100% OK** (Ficha, Situação-Problema, DUA, Quiz/Gabarito pareados e referências consolidadas na última aula).
3. **Registrar a nova disciplina no frontend (`src/lib/content.ts`):**
   - Importar `../content/<nova-id>/index.json` e registrá-lo em `disciplinasMap`.
   - Expandir o `import.meta.glob` para `../content/*/aula-*.json` (carregamento sob demanda com code-splitting automático por aula).
   - Exibir o novo card na `HomePage.tsx` a partir de `catalogo.disciplinas`.
4. **Produzir ativos visuais (padrão híbrido):**
   - Gerar o piloto do Módulo 1 em `public/media/<nova-id>/aula-XX-rv-YY.{svg,jpg}`.
   - Rodar novamente `python scripts/build_curriculum.py` para vincular os campos `"midia"`.
   - Após aprovação visual, escalar para os demais módulos.
5. **Validar e publicar no GitHub Pages:**
   ```bash
   npm run build
   git add .
   git commit -m "feat: adicionar disciplina <nova-id>"
   git push origin main
   ```
   - Requisitos de deploy já configurados: `vite.config.ts` com `base: './'`, roteamento por hash (`#/disciplina/<id>/aula-XX`), workflow `.github/workflows/deploy.yml` com `actions/configure-pages@v5` (`enablement: true`) e repositório configurado como **Public** (no plano GitHub Free) com **Pages → Source: GitHub Actions**.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/media/logo-eptech-dark.png" />
    <img src="./public/media/logo-eptech.png" alt="EPTech — Tech Education 3.0" height="84" />
  </picture>
</p>

# EPTech — Tech Education 3.0

Plataforma web estática de **Material Didático Digital Interativo** para o Ensino Técnico Profissionalizante, construída com **Vite + React + TypeScript + Tailwind CSS + Lucide Icons**, focada em legibilidade, acessibilidade (**WCAG 2.2 AA / DUA**) e impressão limpa em formato **A4**.

## Autoria

**Prof. Raimundo Nonato de Sousa**
- Especialista em Docência para a Educação Profissional e Tecnológica
- Especialista em Tecnologias Educacionais para a Educação Básica
- Bacharel em Sistemas de Informação

> *Iniciativa educacional independente para o Ensino Técnico Profissionalizante.*

---

## Recursos da Plataforma

- **Design System Tech Education 3.0:** Tipografia editorial (`Kanit`, `Inter` e `JetBrains Mono`), modo claro/escuro e boxes semânticos com contraste WCAG 2.2 AA/AAA (sempre combinando cor, ícone Lucide e rótulo textual).
- **Trilha Curricular Completa (`introdia`):** 40 aulas organizadas em 4 módulos progressivos de *Introdução à Inteligência Artificial*.
- **Sala de Aula Interativa (estilo Stripe Docs / Rocketseat):**
  - Sidebar esquerda agrupada pelos 4 módulos com barra de progresso e marcação de aulas concluídas (`localStorage`).
  - Busca rápida global (`Ctrl+K`) em títulos, conteúdo, questões e termos do glossário das 40 aulas.
  - Sumário dinâmico à direita (Table of Contents) com rastreamento de leitura.
  - Cartões diagramáticos para infográficos/ilustrações e acordeões acessíveis de **Descrição Textual Detalhada (DUA)**.
  - **Autoavaliação** interativa persistida por aula no `localStorage`.
  - **Quiz Interativo** com gabarito comentado expansível individualmente e botão global *Revelar / Ocultar Todos os Gabaritos*.
- **Recursos Visuais Híbridos (SVG + Ilustrações IA):** infográficos, mapas conceituais e fluxogramas em **SVG vetorial** (texto nítido no A4) combinados com ilustrações educativas sem texto embutido, lightbox de ampliação e acordeão **Descrição Textual Detalhada (DUA)**.
- **Referências Consolidadas:** todas as referências bibliográficas e documentais da disciplina são deduplicadas automaticamente e compiladas ao final da última aula (Aula 40).
- **Modo de Impressão A4 (`@media print`):** oculta barras de navegação, força modo claro de alto contraste, evita quebras no meio de caixas/tabelas/questões, expande automaticamente gabaritos e descrições DUA e inclui os créditos autorais no cabeçalho e rodapé impresso.

> **Documentação de Padrões e Replicação:** todas as decisões arquiteturais, editoriais, visuais (padrão híbrido SVG + ilustrações) e o checklist completo para adicionar novas disciplinas ao portal estão documentados em [`docs/PADRAO-REPLICACAO-DISCIPLINAS.md`](./docs/PADRAO-REPLICACAO-DISCIPLINAS.md).

---

## Estrutura do Projeto

```text
EPTech/
├── .github/workflows/deploy.yml            # Build e deploy automático no GitHub Pages
├── docs/
│   └── PADRAO-REPLICACAO-DISCIPLINAS.md    # Decisões arquiteturais e guia de replicação
├── disciplinas/
│   └── introdia/
│       ├── curso.json                      # Metadados da disciplina e dos 4 módulos
│       └── aulas-docx/                     # 40 guias originais em Word (.docx)
├── public/
│   └── media/introdia/                     # Infográficos SVG e ilustrações educativas
├── scripts/
│   └── build_curriculum.py                 # Pipeline semântico DOCX -> JSON + mídia + auditoria
├── src/
│   ├── content/                            # JSONs normalizados (catalogo.json, index.json, aula-01..40.json)
│   ├── components/                         # Componentes UI, DUA, Quiz, Busca Ctrl+K, Topbar, Sidebar, TOC
│   ├── pages/                              # HomePage e LessonPage
│   ├── lib/                                # Carregamento, busca e persistência localStorage
│   ├── types/                              # Tipagens TypeScript do currículo
│   └── index.css                           # Tokens Tech Education 3.0 e regras @media print A4
├── audit-report.md                         # Relatório de conformidade das 40 aulas
└── vite.config.ts                          # Build estático compatível com GitHub Pages (base: './')
```

---

## Como Atualizar ou Adicionar Aulas

Sempre que editar arquivos `.docx` em `disciplinas/<id>/aulas-docx/` ou metadados em `curso.json`, execute o script de ingestão curricular (requer Python 3 com `python-docx`):

```bash
python scripts/build_curriculum.py
```

O comando regenera todos os arquivos em `src/content/` e atualiza o relatório de conformidade em `audit-report.md`.

---

## Desenvolvimento Local e Build

```bash
# 1. Instalar dependências
npm install

# 2. Executar servidor de desenvolvimento
npm run dev

# 3. Gerar build de produção (validação TypeScript + Vite)
npm run build

# 4. Pré-visualizar build de produção localmente
npm run preview
```

---

## Deploy no GitHub Pages

O repositório já inclui o workflow `.github/workflows/deploy.yml`:

1. Suba o projeto para um repositório no GitHub na branch `main`.
2. Acesse **Settings → Pages** no repositório.
3. Em **Build and deployment → Source**, selecione **GitHub Actions**.
4. A cada `git push` na branch `main`, a aplicação será compilada e publicada automaticamente.

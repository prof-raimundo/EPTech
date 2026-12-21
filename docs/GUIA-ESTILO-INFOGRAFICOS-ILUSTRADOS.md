# Guia de Estilo Visual — Infográficos Editoriais Ilustrados (Padrão `IA - Verões e Invernos.png`)

**Referência oficial preservada em:** `public/media/referencia/IA - Verões e Invernos.png`  
**Aplicação piloto ao vivo:** Aula 05 (`public/media/introdia/aula-05-rv-03.png`)  
**Autoria do Portal:** Prof. Raimundo Nonato de Sousa — EPTech (Tech Education 3.0)

---

## 1. Análise Técnica e Estética da Referência

A imagem de referência **`IA - Verões e Invernos.png`** define o padrão visual alvo para todos os 133 recursos visuais da disciplina *Introdução à Inteligência Artificial* (e futuras disciplinas do EPTech):

| Característica | Especificação da Referência |
| :--- | :--- |
| **Dimensões & Proporção** | **Livre / adaptada ao conteúdo** (sem recorte rígido; ex.: panorâmica para linhas do tempo como `1408×768`, equilibrada para mapas conceituais, vertical para fluxogramas e funis) |
| **Formato de Arquivo** | `PNG` em qualidade máxima (preservando proporção natural e nitidez editorial) |
| **Estilo Gráfico** | **Infográfico Editorial Ilustrado Realista** (revista científica / *National Geographic* / *Visual Thinking* de alta definição) |
| **Traço e Acabamento** | Acabamento realista e detalhado com contornos limpos, iluminação natural/volumétrica, sombreamento rico e texturas verossímeis (papel, vidro, metal, madeira, circuitos luminosos) |
| **Fundo Narrativo** | **Atmosfera contínua em gradiente temático** (ex.: pergaminho quente → azul-gelo glacial → luz dourada → azul-noturno tecnológico), nunca fundo branco chapado com caixas frias isoladas |
| **Metáforas Visuais** | Elementos pictóricos concretos integrados ao fluxo de leitura (pergaminhos, ondas congeladas, circuitos luminosos, cérebros/redes neurais, globos, cenas escolares/profissionais, telas reais) |
| **Tipografia Integrada** | Português (PT-BR) nativo: título principal em **CAIXA ALTA condensada negrito** no topo; títulos de colunas/fases no topo e/ou rodapé; **legendas telegráficas curtas** (2 a 6 palavras por ponto) |
| **Fluxo de Leitura** | Progressão clara da **esquerda para a direita** (ou painéis comparativos / fluxograma visual) guiada por trilhas orgânicas, feixes luminosos ou setas curvas desenhadas à mão |
| **Acessibilidade (DUA)** | Alto contraste entre texto e fundo + preservação obrigatória do acordeão **Descrição Textual Detalhada (DUA)** abaixo da imagem no portal e na impressão A4 |

---

## 2. Anatomia do Prompt Mestre (Template Replicável)

Para garantir consistência visual entre todas as 133 imagens (e em disciplinas futuras), todo prompt gerado por `scripts/generate_image_prompts.py` segue 6 blocos fixos:

1. **Diretriz de Estilo Realista + Referência:** instrução explícita para priorizar **qualidade visual máxima e estilo editorial ilustrado realista** inspirado em `IA - Verões e Invernos.png`, com iluminação rica, texturas reais e fundo atmosférico contínuo.
2. **Proporção Adaptativa ao Conteúdo:** cada imagem usa a proporção ideal ao seu tipo (horizontal panorâmica para linhas do tempo e trilhas, equilibrada para mapas conceituais e cenas duplas, vertical para árvores de decisão e funis), **sem recorte rígido**.
3. **Título Principal (PT-BR):** frase curta em caixa alta centralizada no topo da imagem.
4. **Estrutura de Fases / Colunas / Painéis:** extraída diretamente da descrição textual DUA da aula, convertendo cada bloco em **metáfora visual concreta + rótulo curto em português**.
5. **Paleta Atmosférica e Contraste:** transição cromática coerente com o tema pedagógico (ex.: quente/âmbar para alertas ou mitos, verde esmeralda/azul-petróleo para boas práticas e soluções técnicas, azul-noturno luminoso para conceitos avançados).
6. **Restrições de Qualidade Tipográfica:** exigir português do Brasil com acentuação correta, proibir parágrafos longos dentro da imagem, proibir marcas d'água, brasões ou selos governamentais.

---

## 3. Fluxo Completo de Produção e Conversão em Lote

### Passo 1 — Gerar/atualizar o catálogo de 133 prompts mestres
```bash
python scripts/generate_image_prompts.py
```
Gera:
- `docs/prompts-imagens-introdia.json` (manifesto estruturado para automação)
- `docs/prompts-imagens-introdia.md` (caderno de prompts prontos para copiar/colar no Gemini / AI Studio / Nano Banana)

### Passo 2 — Gerar imagens em lote via Gemini API (com referência visual few-shot)
Defina sua chave da API do Google AI Studio (`GEMINI_API_KEY`) e execute por aula, por módulo ou em lote completo:

```powershell
# Exemplo no PowerShell (gera apenas a Aula 32 primeiro)
$env:GEMINI_API_KEY="SUA_CHAVE_AQUI"
python scripts/batch_generate_images.py --aula 32

# Exemplo por módulo (Módulo 1 = Aulas 01 a 04)
python scripts/batch_generate_images.py --modulo 1

# Exemplo para gerar todas as pendentes (respeitando cota com pausa entre chamadas)
python scripts/batch_generate_images.py --only-missing --delay 8
```

> O script envia automaticamente `public/media/referencia/IA - Verões e Invernos.png` como **referência visual de estilo** junto ao prompt de cada aula, salva em `public/media/introdia/aula-XX-rv-YY.png` **preservando a proporção natural e máxima qualidade** (sem recorte rígido), remove o `.svg`/`.jpg` anterior daquele slot e reexecuta `scripts/build_curriculum.py`.

### Passo 3 — Converter imagens produzidas manualmente (Nano Banana / Gemini Web)
Se você gerar imagens manualmente (ex.: no Gemini ou Nano Banana) e salvá-las em uma pasta de entrada (como `public/media/inbox/`) com o nome `aula-32-rv-02.png` (ou `.jpg`/`.webp`), rode:

```bash
python scripts/convert_and_sync_media.py --inbox public/media/inbox
```

O script:
1. Converte as imagens para **PNG otimizado preservando 100% a proporção natural e a qualidade visual** (zero recorte ou distorção).
2. Move para `public/media/introdia/aula-XX-rv-YY.png` e remove versões antigas `.svg`/`.jpg` substituídas.
3. Atualiza automaticamente os 40 JSONs via `scripts/build_curriculum.py`.
4. Gera o painel de progresso em `docs/media-migration-report-introdia.md`.

---

## 4. Checklist de Revisão Ortográfica e Pedagógica (QA)

Ao aprovar cada imagem gerada por IA com texto integrado em PT-BR, verifique sempre:
- [ ] **Acentuação e ortografia em PT-BR:** conferir datas, siglas e palavras-chave (evitando deslizes comuns de geração como `"FINOACIAMENTO"` ou troca de dígitos em anos como `1950`/`1958`).
- [ ] **Fidelidade curricular:** os conceitos, números de minutos e etapas correspondem ao texto da aula e à descrição DUA.
- [ ] **Legibilidade em tela e A4:** textos legíveis sem precisar dar zoom extremo e bom contraste mesmo em impressão P&B.
- [ ] **Identidade independente:** ausência de brasões, selos governamentais ou marcas d'água de ferramentas.

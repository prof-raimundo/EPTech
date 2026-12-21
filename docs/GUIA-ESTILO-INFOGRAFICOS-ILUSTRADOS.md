# Guia de Estilo Visual — Padrão Editorial EPTech (4 Arquétipos Oficiais)

**Referências oficiais analisadas:** acervo completo das Aulas 01 a 16 (`public/media/introdia/aula-01-rv-01.webp` a `aula-16-rv-01.webp`) + `public/media/referencia/IA - Verões e Invernos.png`  
**Autoria do Portal:** Prof. Raimundo Nonato de Sousa — EPTech (Tech Education 3.0)

---

## 1. Diretriz Central: Qualidade, Estilo Realista e Proporção Natural

- **Proporção guiada pelo conteúdo (nunca rígida):** cada recurso utiliza a orientação que melhor serve à sua leitura pedagógica — **paisagem (`16:9`)** para trilhas, linhas do tempo, escadas e comparações lado a lado; **retrato (`9:16` / `3:4`)** para fluxogramas decisórios verticais e funis; **equilibrada (`4:3`)** para mapas conceituais radiais.
- **Formato otimizado para web:** as imagens oficiais são convertidas para **WebP de alta qualidade (`quality=90`, método `6`)** preservando **100% da proporção original** (zero recorte, zero distorção), reduzindo arquivos de ~4 MB para ~250–450 KB sem perda visual de nitidez.
- **Tipografia PT-BR integrada:** títulos fortes em caixa alta condensada no topo, numeração destacada (`01`, `02`, `03`, `04`), rótulos curtos e legíveis em português — sempre acompanhados no portal pelo **botão Ampliar (lightbox)** e pelo **acordeão acessível DUA**.

---

## 2. Os 4 Arquétipos Visuais Oficiais do Portal

| Arquétipo | Quando Usar | Orientação Ideal | Referência Real no Acervo | Características Visuais |
| :---: | :--- | :--- | :--- | :--- |
| **A** | Infográficos horizontais, trilhas de módulos, escadas de etapas, 50 min, mapas estruturados | **Paisagem (`16:9` / `4:3`)** | `aula-01-rv-01.webp` (Trilha) e `aula-14-rv-03.webp` (4 Passos da Auditoria) | Fundo papel creme texturizado (`#F5F4EE`), título em caixa alta condensada, numeração grande (`01`–`04`), ícones técnicos limpos, paleta institucional (`#C0392B`, `#D97706`, `#0F766E`, `#008241`, `#1E3A5F`). |
| **B** | Fluxogramas decisórios, árvores de classificação, funis com ramificações `[SIM]` / `[NÃO]` | **Retrato / Vertical (`9:16` / `3:4`)** | `aula-02-rv-03.webp` (Chave de Classificação em 3 Passos) | Fundo papel creme (`#F5F4EE`), blocos sequenciais numerados (`01`, `02`, `03`), conectores ortogonais explícitos `[ SIM ]` e `[ NÃO ]`, quadro de síntese dos critérios na base. |
| **C** | Ilustrações de cenas educativas, comparações lado a lado (Mito × Realidade, Prática Inadequada × Adequada) | **Paisagem (`16:9`)** | `aula-01-rv-03.webp` (Ficção × Realidade) | Título e caixa de *Função Pedagógica* no topo, dois quadros ilustrados detalhados com personagens brasileiros expressivos, selos coloridos no topo de cada painel, balões curtos em PT-BR e barras de conclusão na base. |
| **D** | Linhas do tempo históricas, jornadas de projeto, sínteses evolutivas ricas | **Paisagem panorâmica (`16:9`)** | `IA - Verões e Invernos.png` | Ilustração editorial estilo revista científica (*Visual Thinking*), fundo atmosférico contínuo em gradiente narrativo, metáforas pictóricas realistas integradas ao fluxo da esquerda para a direita. |

---

## 3. Fluxo de Importação e Conversão para Novas Imagens (Aulas 16–40 e Futuras Disciplinas)

### 1. Consultar os prompts prontos das imagens pendentes
Abra [`docs/prompts-imagens-introdia.md`](./prompts-imagens-introdia.md) — todas as imagens já importadas aparecem marcadas como `✅ PRONTO`, e apenas as pendentes (Aulas 16–40) exibem o prompt completo calibrado no arquétipo correto (**A, B, C ou D**).

### 2. Importar novas imagens geradas (uma a uma ou em lote)
Coloque as novas imagens geradas em `public/media/inbox/` (o script reconhece tanto nomes padronizados `aula-32-rv-02.png` quanto nomes descritivos como `Aula 32 — Infográfico 2 — As Três Lentes.png`) e execute:

```bash
python scripts/convert_and_sync_media.py --inbox public/media/inbox
```

O script automaticamente:
1. Identifica a qual `aula-XX-rv-YY` cada imagem pertence.
2. Converte para **WebP de alta nitidez (`quality=90`) preservando 100% da proporção natural** (paisagem ou retrato).
3. Remove versões antigas `.svg`/`.jpg`/`.png` daquele slot.
4. Executa `scripts/build_curriculum.py` para atualizar todos os JSONs.
5. Atualiza o painel de progresso em `docs/media-migration-report-introdia.md`.

### 3. Geração automática opcional via Gemini API
Caso queira gerar em lote por linha de comando com sua chave do Google AI Studio (`GEMINI_API_KEY`):
```powershell
$env:GEMINI_API_KEY="SUA_CHAVE_AQUI"
python scripts/batch_generate_images.py --aula 32
```

---

## 4. Checklist de Qualidade (QA)
- [ ] **Proporção natural preservada** (sem achatamento nem recorte nas bordas).
- [ ] **Ortografia e acentuação PT-BR revisadas** (datas, termos técnicos e siglas corretos).
- [ ] **Sem marcas d'água** de ferramentas externas nem brasões/selos governamentais.
- [ ] **Leitura confortável** tanto na sala de aula quanto no botão **Ampliar** e na impressão **A4**.

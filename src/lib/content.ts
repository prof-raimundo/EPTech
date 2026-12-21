import catalogoJson from '../content/catalogo.json';
import introdiaIndexJson from '../content/introdia/index.json';
import type {
  AulaDetalhada,
  Catalogo,
  DisciplinaIndex,
  SearchHit,
} from '../types/curriculum';
import { normalizeText } from './slugify';

export const AUTHOR_CREDITS = {
  nome: 'Prof. Raimundo Nonato de Sousa',
  titulacoes: [
    'Especialista em Docência para a Educação Profissional e Tecnológica',
    'Especialista em Tecnologias Educacionais para a Educação Básica',
    'Bacharel em Sistemas de Informação',
  ],
  iniciativa: 'Iniciativa educacional independente para o Ensino Técnico Profissionalizante',
  ano: '2026/2027',
};

export const catalogo: Catalogo = catalogoJson as Catalogo;

const disciplinasMap: Record<string, DisciplinaIndex> = {
  introdia: introdiaIndexJson as unknown as DisciplinaIndex,
};

export function getDisciplinaIndex(disciplinaId: string): DisciplinaIndex | null {
  return disciplinasMap[disciplinaId] ?? null;
}

const aulaLoaders = import.meta.glob('../content/introdia/aula-*.json');
const aulaCache = new Map<string, AulaDetalhada>();
let allLessonsPromise: Promise<AulaDetalhada[]> | null = null;

export async function loadAula(
  disciplinaId: string,
  slug: string
): Promise<AulaDetalhada | null> {
  const cacheKey = `${disciplinaId}:${slug}`;
  const cached = aulaCache.get(cacheKey);
  if (cached) return cached;

  const loaderPath = `../content/${disciplinaId}/${slug}.json`;
  const loader = aulaLoaders[loaderPath];
  if (!loader) return null;

  const mod = (await loader()) as { default: AulaDetalhada };
  const data = mod.default;
  aulaCache.set(cacheKey, data);
  return data;
}

export async function loadAllAulas(disciplinaId: string): Promise<AulaDetalhada[]> {
  if (disciplinaId !== 'introdia') return [];
  if (!allLessonsPromise) {
    allLessonsPromise = Promise.all(
      Object.entries(aulaLoaders).map(async ([path, loader]) => {
        const match = path.match(/(aula-\d+)\.json$/);
        const slug = match ? match[1] : '';
        const cacheKey = `${disciplinaId}:${slug}`;
        const cached = aulaCache.get(cacheKey);
        if (cached) return cached;
        const mod = (await loader()) as { default: AulaDetalhada };
        aulaCache.set(cacheKey, mod.default);
        return mod.default;
      })
    ).then((list) => list.sort((a, b) => a.ordem - b.ordem));
  }
  return allLessonsPromise;
}

function buildSnippet(text: string, queryNorm: string, maxLen = 150): string {
  const normFull = normalizeText(text);
  const idx = normFull.indexOf(queryNorm);
  if (idx === -1) return text.slice(0, maxLen) + (text.length > maxLen ? '…' : '');
  const start = Math.max(0, idx - 45);
  const end = Math.min(text.length, idx + queryNorm.length + 95);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

export async function searchCurriculum(
  disciplinaId: string,
  query: string
): Promise<SearchHit[]> {
  const qNorm = normalizeText(query);
  if (qNorm.length < 2) return [];

  const aulas = await loadAllAulas(disciplinaId);
  const titleHits: SearchHit[] = [];
  const glossaryHits: SearchHit[] = [];
  const contentHits: SearchHit[] = [];

  for (const aula of aulas) {
    // 1. Título e ficha técnica
    const tituloNorm = normalizeText(aula.titulo);
    const tema = Object.entries(aula.ficha_tecnica).find(([k]) =>
      normalizeText(k).includes('tema central')
    )?.[1];

    if (tituloNorm.includes(qNorm) || (tema && normalizeText(tema).includes(qNorm))) {
      titleHits.push({
        disciplinaId,
        slug: aula.slug,
        ordem: aula.ordem,
        titulo: aula.titulo,
        modulo: aula.modulo,
        categoria: 'aula',
        destaqueTitulo: aula.titulo,
        trecho: tema || aula.modulo_titulo || 'Guia de Estudo Completo',
      });
    }

    // 2. Glossário
    for (const item of aula.glossario) {
      const termNorm = normalizeText(item.termo);
      const defNorm = normalizeText(item.definicao);
      if (termNorm.includes(qNorm) || defNorm.includes(qNorm)) {
        glossaryHits.push({
          disciplinaId,
          slug: aula.slug,
          ordem: aula.ordem,
          titulo: aula.titulo,
          modulo: aula.modulo,
          categoria: 'glossario',
          destaqueTitulo: `Glossário: ${item.termo}`,
          trecho: buildSnippet(item.definicao, qNorm),
        });
      }
    }

    // 3. Conteúdo (blocos e quiz) — no máximo 1 ocorrência prioritária por aula
    let foundContent = false;
    for (const bloco of aula.blocos) {
      let candidateText = '';
      if (bloco.tipo === 'heading' || bloco.tipo === 'paragrafo') {
        candidateText = bloco.texto;
      } else if (bloco.tipo === 'box') {
        candidateText = bloco.conteudo;
      } else if (bloco.tipo === 'recurso-visual') {
        candidateText = `${bloco.titulo} ${bloco.detalhes.join(' ')}`;
      }
      if (candidateText && normalizeText(candidateText).includes(qNorm)) {
        contentHits.push({
          disciplinaId,
          slug: aula.slug,
          ordem: aula.ordem,
          titulo: aula.titulo,
          modulo: aula.modulo,
          categoria: 'conteudo',
          destaqueTitulo: aula.titulo,
          trecho: buildSnippet(candidateText, qNorm),
        });
        foundContent = true;
        break;
      }
    }

    if (!foundContent) {
      for (const q of aula.quiz) {
        if (normalizeText(q.texto).includes(qNorm)) {
          contentHits.push({
            disciplinaId,
            slug: aula.slug,
            ordem: aula.ordem,
            titulo: aula.titulo,
            modulo: aula.modulo,
            categoria: 'conteudo',
            destaqueTitulo: `${aula.titulo} — Quiz Q${q.numero}`,
            trecho: buildSnippet(q.texto, qNorm),
          });
          break;
        }
      }
    }
  }

  return [...titleHits, ...glossaryHits, ...contentHits].slice(0, 30);
}

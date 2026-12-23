export interface AutorInfo {
  nome: string;
  titulacoes: string[];
  ano?: string;
}

export interface AutoriaAula {
  autor: string;
  formacao: string[];
  aviso_legal: string;
}

export interface ModuloMeta {
  numero: number;
  titulo: string;
  semanas: string;
  aula_inicio: number;
  aula_fim: number;
}

export interface AulaResumo {
  ordem: number;
  slug: string;
  titulo: string;
  modulo: number | null;
  modulo_titulo: string | null;
  ficha_tecnica: Record<string, string>;
  qtd_questoes: number;
}

export interface DisciplinaResumo {
  id: string;
  titulo: string;
  curso: string;
  total_aulas: number;
  cor_destaque: string;
}

export interface Catalogo {
  disciplinas: DisciplinaResumo[];
}

export interface DisciplinaIndex {
  id: string;
  slug: string;
  titulo: string;
  curso: string;
  natureza: string;
  autor: AutorInfo;
  carga_horaria_total: string;
  total_aulas: number;
  versao_curriculo: string;
  design_system: string;
  descricao: string;
  cor_destaque: string;
  icone: string;
  modulos: ModuloMeta[];
  aulas: AulaResumo[];
}

export interface HeadingBlock {
  tipo: 'heading';
  nivel: number;
  texto: string;
}

export interface ParagrafoBlock {
  tipo: 'paragrafo';
  secao: string;
  texto: string;
}

export interface BoxBlock {
  tipo: 'box';
  variante: string;
  rotulo: string;
  secao: string;
  conteudo: string;
  midia?: string;
}

export interface TabelaBlock {
  tipo: 'tabela';
  secao: string;
  legenda: string;
  cabecalho: string[];
  linhas: string[][];
}

export interface RecursoVisualBlock {
  tipo: 'recurso-visual';
  secao: string;
  titulo: string;
  detalhes: string[];
  midia?: string;
}

export type AulaBloco =
  | HeadingBlock
  | ParagrafoBlock
  | BoxBlock
  | TabelaBlock
  | RecursoVisualBlock;

export interface QuizItem {
  numero: number;
  texto: string;
}

export interface GlossarioItem {
  termo: string;
  definicao: string;
}

export interface AuditoriaAula {
  tem_ficha: boolean;
  tem_situacao_problema: boolean;
  tem_descricao_dua: boolean;
  qtd_questoes: number;
  qtd_respostas: number;
  alertas: string[];
}

export interface AulaDetalhada {
  arquivo_origem: string;
  ordem: number;
  slug: string;
  titulo: string;
  modulo: number | null;
  modulo_titulo: string | null;
  autoria: AutoriaAula;
  ficha_tecnica: Record<string, string>;
  blocos: AulaBloco[];
  quiz: QuizItem[];
  gabarito: QuizItem[];
  autoavaliacao: string[];
  glossario: GlossarioItem[];
  referencias: string[];
  auditoria: AuditoriaAula;
}

export interface TocItem {
  id: string;
  texto: string;
  nivel: number;
}

export interface SearchHit {
  disciplinaId: string;
  slug: string;
  ordem: number;
  titulo: string;
  modulo: number | null;
  categoria: 'aula' | 'glossario' | 'conteudo';
  destaqueTitulo: string;
  trecho: string;
}

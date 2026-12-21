import React, { useCallback, useEffect, useState } from 'react';
import { getDisciplinaIndex } from './lib/content';
import {
  getCompletedLessons,
  getLastVisitedLesson,
  getPanelOpen,
  getStoredTheme,
  setLastVisitedLesson,
  setPanelOpen,
  setStoredTheme,
  toggleCompletedLesson,
  type ThemeMode,
} from './lib/storage';
import { SearchModal } from './components/SearchModal';
import { Topbar } from './components/Topbar';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';

const DEFAULT_DISCIPLINA = 'introdia';

interface RouteState {
  view: 'home' | 'lesson';
  disciplinaId: string;
  slug: string;
}

function parseHashRoute(): RouteState {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  const match = hash.match(/^disciplina\/([^/]+)\/(aula-\d+)$/i);
  if (match) {
    return {
      view: 'lesson',
      disciplinaId: match[1],
      slug: match[2].toLowerCase(),
    };
  }
  return {
    view: 'home',
    disciplinaId: DEFAULT_DISCIPLINA,
    slug: 'aula-01',
  };
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute());
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme());
  const [searchOpen, setSearchOpen] = useState(false);
  const [desktopLeftOpen, setDesktopLeftOpen] = useState<boolean>(() => getPanelOpen('left', true));
  const [desktopRightOpen, setDesktopRightOpen] = useState<boolean>(() => getPanelOpen('right', true));
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const [completedSlugs, setCompletedSlugs] = useState<string[]>(() =>
    getCompletedLessons(DEFAULT_DISCIPLINA)
  );
  const [lastVisitedSlug, setLastVisitedSlug] = useState<string | null>(() =>
    getLastVisitedLesson(DEFAULT_DISCIPLINA)
  );

  const disciplina = getDisciplinaIndex(route.disciplinaId) ?? getDisciplinaIndex(DEFAULT_DISCIPLINA)!;

  // Aplica classe dark no elemento <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    setStoredTheme(theme);
  }, [theme]);

  // Sincroniza navegação com hash do navegador (voltar/avançar)
  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Salva última aula visitada e atualiza título da página
  useEffect(() => {
    if (route.view === 'lesson') {
      setLastVisitedLesson(disciplina.id, route.slug);
      setLastVisitedSlug(route.slug);
      const aulaResumo = disciplina.aulas.find((a) => a.slug === route.slug);
      document.title = aulaResumo
        ? `${aulaResumo.titulo} | EPTech — ${disciplina.titulo}`
        : `EPTech — ${disciplina.titulo}`;
    } else {
      document.title = 'EPTech — Tech Education 3.0 | Material Didático Digital Interativo';
    }
  }, [route, disciplina]);

  // Atalho global Ctrl+K / Cmd+K para busca instantânea
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateHome = useCallback(() => {
    window.location.hash = '/';
    setRoute({ view: 'home', disciplinaId: DEFAULT_DISCIPLINA, slug: 'aula-01' });
    setMobileSidebarOpen(false);
    setMobileTocOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateLesson = useCallback(
    (slug: string) => {
      window.location.hash = `/disciplina/${disciplina.id}/${slug}`;
      setRoute({ view: 'lesson', disciplinaId: disciplina.id, slug });
      setMobileSidebarOpen(false);
      setMobileTocOpen(false);
    },
    [disciplina.id]
  );

  const handleToggleDesktopLeft = useCallback(() => {
    setDesktopLeftOpen((prev) => {
      const next = !prev;
      setPanelOpen('left', next);
      return next;
    });
  }, []);

  const handleToggleDesktopRight = useCallback(() => {
    setDesktopRightOpen((prev) => {
      const next = !prev;
      setPanelOpen('right', next);
      return next;
    });
  }, []);

  const handleTopbarToggleLeft = useCallback(() => {
    if (window.innerWidth >= 1024) {
      handleToggleDesktopLeft();
    } else {
      setMobileTocOpen(false);
      setMobileSidebarOpen((prev) => !prev);
    }
  }, [handleToggleDesktopLeft]);

  const handleTopbarToggleRight = useCallback(() => {
    if (window.innerWidth >= 1280) {
      handleToggleDesktopRight();
    } else {
      setMobileSidebarOpen(false);
      setMobileTocOpen((prev) => !prev);
    }
  }, [handleToggleDesktopRight]);

  const handleToggleCompleted = useCallback(
    (slug: string) => {
      const updated = toggleCompletedLesson(disciplina.id, slug);
      setCompletedSlugs(updated);
    },
    [disciplina.id]
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const currentAulaResumo =
    route.view === 'lesson'
      ? disciplina.aulas.find((a) => a.slug === route.slug)
      : undefined;

  return (
    <div className="min-h-screen bg-slate-50 text-[#334155] transition-colors dark:bg-[#0B1120] dark:text-slate-200">
      <Topbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        onGoHome={navigateHome}
        showPanelToggles={route.view === 'lesson'}
        leftSidebarOpen={desktopLeftOpen}
        rightTocOpen={desktopRightOpen}
        onToggleLeftSidebar={handleTopbarToggleLeft}
        onToggleRightToc={handleTopbarToggleRight}
        breadcrumbDisciplina={route.view === 'lesson' ? disciplina.titulo : undefined}
        breadcrumbAula={currentAulaResumo?.titulo}
        showPrintButton={route.view === 'lesson'}
      />

      {route.view === 'home' ? (
        <HomePage
          disciplina={disciplina}
          completedSlugs={completedSlugs}
          lastVisitedSlug={lastVisitedSlug}
          onOpenLesson={navigateLesson}
          onOpenSearch={() => setSearchOpen(true)}
        />
      ) : (
        <LessonPage
          disciplina={disciplina}
          slug={route.slug}
          completedSlugs={completedSlugs}
          desktopLeftOpen={desktopLeftOpen}
          desktopRightOpen={desktopRightOpen}
          mobileSidebarOpen={mobileSidebarOpen}
          mobileTocOpen={mobileTocOpen}
          onToggleDesktopLeft={handleToggleDesktopLeft}
          onToggleDesktopRight={handleToggleDesktopRight}
          onCloseMobileSidebar={() => setMobileSidebarOpen(false)}
          onCloseMobileToc={() => setMobileTocOpen(false)}
          onSelectLesson={navigateLesson}
          onToggleCompleted={handleToggleCompleted}
          onGoHome={navigateHome}
        />
      )}

      <SearchModal
        open={searchOpen}
        disciplinaId={disciplina.id}
        onClose={() => setSearchOpen(false)}
        onSelectResult={navigateLesson}
      />
    </div>
  );
};

export default App;

import React, { useEffect, useRef } from 'react';

interface TocSection {
  id: string;
  title: string;
  level: number;
}

interface TableOfContentsProps {
  sections: TocSection[];
  activeSectionId: string | null;
}

const TableOfContents: React.FC<TableOfContentsProps> = ({ sections, activeSectionId }) => {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!activeSectionId || !listRef.current) return;

    const activeLinkElement = listRef.current.querySelector<HTMLAnchorElement>(`a[href="#${activeSectionId}"]`);
    
    if (activeLinkElement) {
      const listItem = activeLinkElement.parentElement as HTMLLIElement;
      if (listItem) {
        // Auto-scroll logic
        const listContainer = listRef.current;
        const containerRect = listContainer.getBoundingClientRect();
        const itemRect = listItem.getBoundingClientRect();
        const isVisible = itemRect.top >= containerRect.top && itemRect.bottom <= containerRect.bottom;

        if (!isVisible) {
          listItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }
  }, [activeSectionId]);
  
  const handleScroll = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      const yOffset = -120; 
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({top: y, behavior: 'smooth'});
    }
  };

  return (
    <aside className="hidden lg:block w-[280px] flex-shrink-0">
      <div className="sticky top-24 space-y-4 p-4 bg-surface border border-black/5 rounded-2xl shadow-premium">
        <h3 className="font-display text-lg font-bold text-primary px-2">Navegação Rápida</h3>
        <nav className="relative">
          <ul ref={listRef} className="relative space-y-1 max-h-[65vh] overflow-y-auto pr-2" style={{scrollBehavior: 'smooth'}}>
            {sections.map(section => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  onClick={(e) => handleScroll(e, section.id)}
                  className={`
                    block text-sm transition-all duration-200 py-2 rounded-md
                    ${section.level === 1 ? 'pl-4 font-semibold' : 'pl-8'}
                    ${activeSectionId === section.id
                      ? 'active'
                      : 'text-slate-600 hover:text-primary'
                    }
                  `}
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  );
};

export default TableOfContents;
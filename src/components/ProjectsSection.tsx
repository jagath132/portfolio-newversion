import { useCallback, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectModal } from './ProjectModal';
import { PortfolioSection } from './PortfolioSection';

export function ProjectsSection() {
  const { projectsData, site } = usePortfolio();
  const [selectedId, setSelectedId] = useState(() => window.location.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1]);
  const selectedProject = projectsData.find(project => project.id === selectedId);
  const closeProject = useCallback(() => setSelectedId(undefined), []);

  return (
    <PortfolioSection id="projects">
      <div className="portfolio-card-grid project-grid">
        {projectsData.map(project => (
          <article className={`portfolio-card project-card${project.featured ? ' project-featured' : ''}`} key={project.id} data-reveal>
            <div className="project-image">
              <img src={project.image} alt={project.imageAlt || project.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            </div>
            <div className="project-copy">
              <h3>{project.title}</h3>
              <p className="project-tools portfolio-mono">{project.tags.join(' · ')}</p>
              <p>{project.description}</p>
              {project.metricNote && <p className="project-tools portfolio-mono">{project.metricNote}</p>}
              <button type="button" className="project-open" aria-label={'View details for ' + project.title}
                aria-haspopup="dialog" onClick={() => setSelectedId(project.id)}>
                {site.projects.buttonLabel} <ArrowUpRight size={17} aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
      {selectedProject && <ProjectModal key={selectedProject.id} project={selectedProject} onClose={closeProject} />}
    </PortfolioSection>
  );
}

import { useState } from 'react';
import { projects } from '../../data/projects';
import { ProjectCard } from '../ProjectCard/ProjectCard';
import styles from './Projects.module.css';

type Filter = 'ALL' | 'AI' | 'SIM' | 'SYSTEMS';

const matchesFilter = (category: string, filter: Filter) => {
  if (filter === 'ALL') return true;
  if (filter === 'AI') return category === 'AI & Vision' || category === 'Applied AI';
  if (filter === 'SIM') return category === 'Scientific Computing';
  return category === 'Systems & Games' || category === 'Full-Stack' || category === 'Data Analytics';
};

const formatCount = (count: number) => String(count).padStart(2, '0');

export function Projects() {
  const [filter, setFilter] = useState<Filter>('ALL');

  const filteredProjects = projects.filter((p) => matchesFilter(p.category, filter));
  const allCount = formatCount(projects.length);
  const aiCount = formatCount(projects.filter((p) => matchesFilter(p.category, 'AI')).length);
  const simCount = formatCount(projects.filter((p) => matchesFilter(p.category, 'SIM')).length);
  const systemsCount = formatCount(projects.filter((p) => matchesFilter(p.category, 'SYSTEMS')).length);

  return (
    <div className={styles.wrapper}>
      {/* Category filter bar */}
      <div className={styles.filterBar} role="group" aria-label="Filter projects by category">
        <button
          type="button"
          aria-pressed={filter === 'ALL'}
          className={`${styles.filterBtn} ${filter === 'ALL' ? styles.filterBtnActive : ''}`}
          onClick={() => setFilter('ALL')}
        >
          ALL WORKS <span className={styles.filterCount}>[{allCount}]</span>
        </button>
        <button
          type="button"
          aria-pressed={filter === 'AI'}
          className={`${styles.filterBtn} ${filter === 'AI' ? styles.filterBtnActive : ''}`}
          onClick={() => setFilter('AI')}
        >
          AI &amp; COMPUTER VISION <span className={styles.filterCount}>[{aiCount}]</span>
        </button>
        <button
          type="button"
          aria-pressed={filter === 'SIM'}
          className={`${styles.filterBtn} ${filter === 'SIM' ? styles.filterBtnActive : ''}`}
          onClick={() => setFilter('SIM')}
        >
          SCIENTIFIC COMPUTING <span className={styles.filterCount}>[{simCount}]</span>
        </button>
        <button
          type="button"
          aria-pressed={filter === 'SYSTEMS'}
          className={`${styles.filterBtn} ${filter === 'SYSTEMS' ? styles.filterBtnActive : ''}`}
          onClick={() => setFilter('SYSTEMS')}
        >
          SYSTEMS &amp; FULL-STACK <span className={styles.filterCount}>[{systemsCount}]</span>
        </button>
      </div>

      <p className={styles.filterStatus} role="status" aria-atomic="true">
        Showing {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'}.
      </p>

      {/* Projects layout grid */}
      <div className={styles.grid}>
        {filteredProjects.map((project, i) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={i}
            isFlagship={project.tier === 'flagship'}
          />
        ))}
      </div>
    </div>
  );
}

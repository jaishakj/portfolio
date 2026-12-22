import { useState } from 'react';
import { Briefcase, Terminal } from 'lucide-react';
import { projects } from '../../data/projects';
import styles from './ProfileCard.module.css';

export function ProfileCard() {
  const [flipped, setFlipped] = useState(false);

  const toggle = () => setFlipped((v) => !v);

  return (
    <button
      type="button"
      className={styles.card}
      aria-pressed={flipped}
      aria-label="Toggle professional and developer view"
      onClick={toggle}
    >
      <div className={`${styles.inner} ${flipped ? styles.flipped : ''}`}>
        <div className={styles.face} aria-hidden={flipped}>
          <span className={styles.diamond} aria-hidden="true" />

          <div className={styles.topRow}>
            <span className={styles.iconTile}>
              <Briefcase size={13} />
            </span>
            <span className={styles.eyebrow}>PROFILE / JJ-SYS</span>
          </div>

          <p className={styles.title}>PROFESSIONAL</p>
          <span className={styles.subtitle}>AI Engineer · Open to Work</span>

          <div className={styles.barcode} aria-hidden="true" />

          <p className={styles.text}>
            Building AI systems that solve real problems, from computer vision
            pipelines to RAG applications.
          </p>

          <div className={styles.footer}>
            <span className={styles.readout}>{String(projects.length).padStart(2, '0')} PROJECTS</span>
            <span className={styles.readout}>AI / CV / WEB</span>
            <span className={`${styles.readout} ${styles.live}`}>
              <span className={styles.dot} /> ACTIVE
            </span>
          </div>
        </div>

        <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
          <span className={`${styles.diamond} ${styles.diamondAlt}`} aria-hidden="true" />

          <div className={styles.topRow}>
            <span className={`${styles.iconTile} ${styles.iconTileAlt}`}>
              <Terminal size={13} />
            </span>
            <span className={styles.eyebrow}>RUNTIME / DEV</span>
          </div>

          <p className={styles.title}>DEV MODE</p>
          <span className={styles.subtitle}>Status: caffeinated</span>

          <div className={styles.barcode} aria-hidden="true" />

          <p className={styles.text}>
            Studied Software Engineering just to become the layer between Claude Code
            and Prod.
          </p>
          <p className={styles.subtext}>
            I spend more time arguing with LLMs than with people, and surprisingly,
            the LLMs usually lose.
          </p>
          <div className={styles.terminal}>
            <span>git commit -m "works on my machine"</span>
            <span>sudo make coffee</span>
            <span>
              Ship &gt; Perfect<span className={styles.cursorBlink} />
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

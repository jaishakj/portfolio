import { ArrowUpRight, Coffee } from 'lucide-react';
import { socialLinks } from '../../data/social';
import { Reveal } from '../Reveal/Reveal';
import { Magnetic } from '../Magnetic/Magnetic';
import styles from './Contact.module.css';

export function Contact() {
  return (
    <div className={styles.wrapper}>
      <div className={styles.grid}>
        {socialLinks.map((link, i) => {
          const Icon = link.icon;
          return (
            <Reveal key={link.label} delay={i * 0.04}>
              <Magnetic strength={10}>
                <a
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
                  className={styles.item}
                  data-cursor-hover
                >
                  <span className={styles.circle}>
                    <Icon width={22} height={22} />
                  </span>
                  <span className={styles.copy}>
                    <span className={styles.label}>{link.label}</span>
                    <span className={styles.value}>{link.value}</span>
                  </span>
                </a>
              </Magnetic>
            </Reveal>
          );
        })}
      </div>

      <Reveal delay={0.28}>
        <a href="#coffee" className={styles.supportBanner} data-cursor-hover>
          <span className={styles.supportLeft}>
            <span className={styles.supportIcon} aria-hidden="true">
              <Coffee size={20} />
            </span>
            <span className={styles.supportCopy}>
              <span className={styles.supportTitle}>Enjoyed the projects or found something useful?</span>
              <span className={styles.supportSub}>
                Fuel late-night AI experiments, GPU runs, and open-source builds.
              </span>
            </span>
          </span>
          <span className={styles.supportCta}>
            Buy me a coffee <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </a>
      </Reveal>
    </div>
  );
}

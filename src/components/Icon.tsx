import type {CSSProperties} from 'react';
import add from '../assets/icons/icon-add.svg';
import backwards from '../assets/icons/icon-backwards.svg';
import check from '../assets/icons/icon-check.svg';
import remove from '../assets/icons/icon-delete.svg';
import edit from '../assets/icons/icon-edit.svg';
import forward from '../assets/icons/icon-forward.svg';
import hide from '../assets/icons/icon-hide.svg';
import more from '../assets/icons/icon-more.svg';
import show from '../assets/icons/icon-show.svg';
import styles from './Icon.module.css';

const icons = {add, backwards, check, delete: remove, edit, forward, hide, more, show};

export type IconName = keyof typeof icons;

/**
 * An icon from src/assets/icons, drawn in the text colour around it: the SVG is a CSS mask
 * over `currentColor`, so no SVG loader is needed. Decorative: the control around it carries the
 * accessible name.
 */
export function Icon({name}: {name: IconName}) {
  const mask = `url("${icons[name]}")`;
  const style = {maskImage: mask, WebkitMaskImage: mask} as CSSProperties;

  return <span className={styles.icon} style={style} aria-hidden="true" data-icon={name} />;
}

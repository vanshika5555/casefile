import Silhouette from '../landing/Silhouette.jsx';
import { AVATAR_TINTS } from '../../lib/ranks.js';

export default function Avatar({ avatar, eyes = false, className = '' }) {
  const variant = avatar?.variant || 'plain';
  const tint = AVATAR_TINTS[avatar?.tint] || AVATAR_TINTS.ash;
  return <Silhouette variant={variant} tint={tint} eyes={eyes} eyesClass="glow-pulse" className={className} />;
}

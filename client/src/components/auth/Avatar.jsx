import Silhouette from '../landing/Silhouette.jsx';
import { AVATAR_TINTS } from '../../lib/ranks.js';
import { portraitUrl } from '../../lib/assets.js';

/** a detective's face: their painted portrait, or the silhouette they chose */
export default function Avatar({ avatar, eyes = false, className = '' }) {
  const portrait = avatar?.portrait && avatar.portrait !== 'none' ? avatar.portrait : null;
  if (portrait)
    return (
      <span className={`relative block overflow-hidden bg-ink ${className}`}>
        <img src={portraitUrl(portrait)} alt="" loading="lazy" draggable="false" className="h-full w-full object-cover object-top sepia-[0.25]" />
        {eyes && <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,transparent_40%,rgba(5,5,5,0.55))]" />}
      </span>
    );
  const variant = avatar?.variant || 'plain';
  const tint = AVATAR_TINTS[avatar?.tint] || AVATAR_TINTS.ash;
  return <Silhouette variant={variant} tint={tint} eyes={eyes} eyesClass="glow-pulse" className={className} />;
}

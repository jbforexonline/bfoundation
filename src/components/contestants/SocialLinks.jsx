import { Instagram, Youtube, Facebook, Twitter, Music2, Globe, PlayCircle } from 'lucide-react';
import './SocialLinks.scss';

// Social media links of a contestant (from the API's `socials`), so people who don't know them
// can go and watch their work. Only the links that are filled in are shown.
const LINKS = [
  ['instagram', 'Instagram', Instagram],
  ['tiktok', 'TikTok', Music2],
  ['youtube', 'YouTube', Youtube],
  ['facebook', 'Facebook', Facebook],
  ['x', 'X / Twitter', Twitter],
  ['website', 'Website', Globe],
  ['video', 'Video', PlayCircle],
];

export default function SocialLinks({ socials, size = 16, labels = false, className = '' }) {
  const items = LINKS.filter(([key]) => socials?.[key]);
  if (!items.length) return null;
  return (
    <div className={`social-links ${labels ? 'social-links--labels' : ''} ${className}`}>
      {items.map(([key, label, Icon]) => (
        <a key={key} href={socials[key]} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
          <Icon size={size} />
          {labels && <span>{label}</span>}
        </a>
      ))}
    </div>
  );
}

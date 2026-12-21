'use client';

import { useState } from 'react';
import { Play, MessageCircle } from 'lucide-react';
import './profileStrip.css';

export type ProfileTile = {
  thumb?: string | null;
  caption?: string;
  textOnly?: boolean;
  views?: number | null;
  estimated?: boolean;
  viewsEstimated?: boolean;
  likes?: number | null;
  comments?: number | null;
};

function metric(p: ProfileTile, net: string) {
  if (net === 'linkedin')
    return p.likes != null && p.comments != null && p.likes + p.comments > 0 ? p.likes + p.comments : null;
  return !p.estimated && !p.viewsEstimated && p.views && p.views > 0 ? p.views : null;
}

function Tile({
  post,
  net,
  active,
  select,
  index,
  only,
}: {
  post: ProfileTile;
  net: string;
  active: boolean;
  select: () => void;
  index: number;
  only: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const count = metric(post, net);
  const text = post.textOnly || failed || !post.thumb;
  const label = net === 'linkedin' ? 'interactions' : 'vues';
  const Icon = net === 'linkedin' ? MessageCircle : Play;
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={only}
      onClick={select}
      aria-label={['Publication ' + (index + 1), post.caption, count != null ? count + ' ' + label : '']
        .filter(Boolean)
        .join(' · ')}
    >
      {!text ? (
        <img src={post.thumb!} alt="" draggable={false} onError={() => setFailed(true)} />
      ) : (
        <span className="ep-caption">{post.caption || 'Post ' + (index + 1)}</span>
      )}
      {count != null && (
        <span className="ep-total">
          <Icon aria-hidden="true" size={12} fill="currentColor" />
          {count.toLocaleString('fr-FR')}
        </span>
      )}
    </button>
  );
}

export function suggestion(post: ProfileTile | undefined, net: string, base?: number | null) {
  if (!post) return 'Reprends une question de client et réponds en vidéo.';
  const score = metric(post, net);
  const ratio = score && base && base > 0 ? Math.floor(score / base) : 0;
  const intro = ratio >= 2 ? ratio.toLocaleString('fr-FR') + ' fois ta médiane. ' : '';
  const text = (post.caption || '').replace(/https?:\/\/\S+/g, '');
  const temp = text.match(
    /il (?:fait|faisait) (-?\d+(?:[.,]\d+)?)\s*(?:degr[ée]s?|°C?)\s+[aà] ([A-ZÀ-Ü][\p{L}-]{1,24})\b/iu,
  );
  if (temp) return intro + '« À ton avis, il faisait combien à ' + temp[2] + ' ce jour-là ? »';
  if (/\?/.test(text)) return intro + 'Donne deux réponses et laisse ton public choisir.';
  if (/\b(?:guide|checklist|modèle|ebook)\b/i.test(text))
    return intro + 'Montre un extrait de ta ressource dans le prochain post.';
  const amount = text.match(
    /\b\d+(?:[.,]\d+)?\s*(?:%|€|euros?\b|jours?\b|heures?\b|ans?\b|mois\b|abonnés?\b|vues?\b)/i,
  );
  if (amount) return intro + 'Fais deviner « ' + amount[0] + ' » avant de donner la réponse.';
  if (/\b(?:arnaque|erreurs?|pièges?|mythes?)\b/i.test(text))
    return intro + 'Fais voter ton public. « Vrai ou faux ? » Puis montre la preuve.';
  return intro + 'Reprends le sujet en FAQ, puis en classement.';
}

export default function ProfileStrip({
  posts,
  net,
  selected,
  onSelect,
}: {
  posts: ProfileTile[];
  net: string;
  selected: number;
  onSelect: (index: number) => void;
}) {
  const items = posts.filter((p) => p && (p.thumb || p.caption)).slice(0, 3);
  const active = items[selected] ? selected : 0;
  if (!items.length) return null;
  const caption = items[active].caption?.replace(/https?:\/\/\S+/g, '').trim();
  return (
    <figure className="ep-strip">
      <div role="group" aria-label="Tes publications">
        {items.map((post, i) => (
          <Tile
            key={(post.thumb || post.caption || '') + i}
            post={post}
            net={net}
            active={i === active}
            select={() => onSelect(i)}
            index={i}
            only={items.length === 1}
          />
        ))}
      </div>
      <figcaption aria-live="polite">
        <b>
          {metric(items[active], net) != null ? (net === 'linkedin' ? 'Interactions' : 'Vues') : 'Publication'} ·{' '}
          {active + 1}/{items.length}
        </b>
        {caption && <span key={active}>{caption}</span>}
      </figcaption>
    </figure>
  );
}

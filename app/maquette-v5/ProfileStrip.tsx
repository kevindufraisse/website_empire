'use client';

import { useState } from 'react';
import { Play, MessageCircle, ArrowRight, Send, Instagram, Check } from 'lucide-react';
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
        <span className="ep-caption">{'Post ' + (index + 1)}</span>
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
  if (ratio >= 2)
    return (
      ratio.toLocaleString('fr-FR') +
      (net === 'linkedin' ? ' fois plus d’interactions que d’habitude.' : ' fois plus de vues que d’habitude.')
    );
  if (post.caption?.includes('?')) return 'Réponds à cette question en vidéo.';
  return 'Garde le sujet et change la première phrase.';
}

function PostFace({ post }: { post: ProfileTile }) {
  const [failed, setFailed] = useState(false);
  return post.thumb && !failed && !post.textOnly ? (
    <img alt="" src={post.thumb} onError={() => setFailed(true)} />
  ) : null;
}

function Result({ post, net, focus, hook }: { post: ProfileTile; net: string; focus: string; hook?: string }) {
  const title =
    post.caption
      ?.replace(/https?:\/\/\S+/g, '')
      .trim()
      .split('\n')[0] || 'Ton prochain post';
  const temp = title.match(
    /il (?:fait|faisait) (-?\d+(?:[.,]\d+)?)\s*(?:degr[ée]s?|°C?)\s+[aà] ([A-ZÀ-Ü][\p{L}-]{1,24})/iu,
  );
  const amount = title.match(
    /\b\d+(?:[.,]\d+)?\s*(?:%|€|euros?\b|jours?\b|heures?\b|ans?\b|mois\b|abonnés?\b|vues?\b)/i,
  );
  const answer = temp ? temp[1] + ' °C' : amount?.[0];
  const keyword = title.match(/\bcommente[rz]?\s+[«“"]?([A-ZÀ-Ü0-9]{2,14})\b/i)?.[1]?.toUpperCase();
  const invite = focus === 'welcome' || focus === 'keyword' || focus === 'offer';
  if (invite)
    return (
      <div className="ep-story-chat">
        <strong>
          {focus === 'welcome'
            ? 'Nouvel abonné'
            : focus === 'keyword'
              ? 'Commentaire · ' + (keyword || 'GUIDE')
              : 'Invitation'}
        </strong>
        <p>
          {focus === 'welcome'
            ? 'Merci de me suivre ! Quel sujet t’intéresse ?'
            : focus === 'keyword'
              ? 'Voici la ressource que tu as demandée.'
              : 'Tu veux en parler en privé ?'}
        </p>
        <span>
          <Send size={12} /> {focus === 'offer' ? 'Fin de ton post' : 'Message automatique'}
        </span>
      </div>
    );
  if (focus === 'interview' || focus === 'routine' || focus === 'repost')
    return (
      <div className="ep-story-week">
        <strong>{focus === 'interview' ? 'Interview IA' : 'Calendrier'}</strong>
        {['Lun', 'Mer', 'Ven'].map((day, i) => (
          <div key={day}>
            <b>{day}</b>
            <span>
              <Play size={11} fill="currentColor" />
              {focus === 'repost' ? 'Relance' : 'Extrait'} {i + 1}
            </span>
          </div>
        ))}
      </div>
    );
  if (focus === 'cascade' || focus === 'nets' || focus === 'publish')
    return (
      <div className="ep-story-share">
        <strong>Un même sujet</strong>
        {(net === 'linkedin'
          ? ['Instagram', 'YouTube', 'Threads']
          : net === 'youtube'
            ? ['Instagram', 'LinkedIn', 'Threads']
            : net === 'instagram'
              ? ['LinkedIn', 'YouTube', 'Threads']
              : ['LinkedIn', 'YouTube', 'Instagram']
        )
          .filter((x) => x.toLowerCase() !== net)
          .map((name) => (
            <div key={name}>
              <b data-name={name}>
                {name === 'LinkedIn' ? (
                  'in'
                ) : name === 'Instagram' ? (
                  <Instagram size={14} />
                ) : name === 'YouTube' ? (
                  <Play size={12} fill="white" />
                ) : (
                  '@'
                )}
              </b>
              {name}
              <Check size={14} />
            </div>
          ))}
      </div>
    );
  const ranked = title.match(
    /^(?:les )?(\d+) (erreurs?|astuces?|conseils?|outils?|raisons?|idées?|étapes?|secrets?)/i,
  );
  if (focus === 'ideas' || (ranked && !answer && !hook))
    return (
      <div className="ep-story-week">
        <strong>{focus === 'ideas' ? '3 angles à tester' : 'Ton classement'}</strong>
        {(focus === 'ideas'
          ? ['Un conseil', 'Une réaction', 'Une question']
          : ['À éviter', 'À corriger', 'En priorité']
        ).map((item, i) => (
          <div key={item}>
            <b>#{3 - i}</b>
            <span>{item}</span>
          </div>
        ))}
      </div>
    );
  if (!answer && !hook && !title.includes('?'))
    return (
      <div className="ep-story-reel ep-vote">
        <PostFace post={post} />
        <strong>Fais voter ton public</strong>
        <p>Et toi, tu en penses quoi ?</p>
        <b>
          <span>Pour</span>
          <span>Contre</span>
        </b>
      </div>
    );
  const question = temp
    ? 'Il faisait combien à ' + temp[2] + ' ce jour-là ?'
    : amount
      ? title.replace(amount[0], '___')
      : hook || title;
  return (
    <div className="ep-story-reel">
      <PostFace post={post} />
      <strong>
        {answer
          ? 'Devine'
          : hook
            ? 'Nouvelle accroche'
            : title.includes('?')
              ? 'Question du jour'
              : 'Ton prochain Reel'}
      </strong>
      <p>{question}</p>
      <b>{answer || (hook ? 'À toi de deviner' : title.includes('?') ? 'Ton avis ?' : 'Pour ou contre ?')}</b>
    </div>
  );
}

function PostStory({ post, net, focus, hook }: { post: ProfileTile; net: string; focus: string; hook?: string }) {
  const count = metric(post, net);
  return (
    <div className="ep-story" aria-label="Exemple de transformation">
      <div className="ep-source">
        <p>{post.caption || 'Ton post'}</p>
        <PostFace post={post} />
        <span>
          {count ? count.toLocaleString('fr-FR') + (net === 'linkedin' ? ' interactions' : ' vues') : focus==='ideas'?'Inspiration':'Ton post'}
        </span>
      </div>
      <div className="ep-transfer">
        <ArrowRight strokeWidth={2.6} />
      </div>
      <div className="ep-result-preview">
        <Result post={post} net={net} focus={focus} hook={hook} />
      </div>
    </div>
  );
}

export default function ProfileStrip({
  posts,
  net,
  selected,
  focus = 'formats',
  hook,
  onSelect,
}: {
  posts: ProfileTile[];
  net: string;
  selected: number;
  focus?: string;
  hook?: string;
  onSelect: (index: number) => void;
}) {
  const items = posts.filter((p) => p && (p.thumb || p.caption)).slice(0, 3);
  const active = items[selected] ? selected : 0;
  if (!items.length) return null;

  return (
    <figure className="ep-strip">
      <PostStory
        key={active + focus}
        post={items[active]}
        net={net}
        focus={focus}
        hook={active === 0 ? hook : undefined}
      />
      {items.length > 1 && (
        <div role="group" aria-label={focus==="ideas"?"Idées de ta niche":"Tes publications"}>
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
      )}
    </figure>
  );
}

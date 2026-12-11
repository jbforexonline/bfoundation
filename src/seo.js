// Page titles and descriptions for search engines. The addresses listed here are also in public/sitemap.xml.
const SITE_URL = 'https://bfoundation.rw';
const NAME = 'BFOUNDATION.RW';

const PAGES = {
  '/': ['BFOUNDATION.RW | Vote for Rwanda’s Top Talent', 'Discover, nominate and vote for Rwanda’s most outstanding talent in music, sports, media and more. One free vote per category, or support with Mobile Money.'],
  '/vote': ['Vote Online for Your Favorite Contestant', 'Cast your free vote or pay with MTN and Airtel Mobile Money to support your favorite contestant in Rwanda.'],
  '/contestants': ['Contestants', 'Meet the contestants competing on BFOUNDATION.RW, see their profiles and support them with your vote.'],
  '/categories': ['Award Categories', 'All the award categories on BFOUNDATION.RW, from music and entertainment to sports and media.'],
  '/hall-of-fame': ['Hall of Fame: Past Winners', 'The winners recognized by BFOUNDATION.RW for excellence in Rwanda, year by year.'],
  '/events': ['Events and Tickets', 'Upcoming BFOUNDATION.RW events in Rwanda. Get your tickets online.'],
  '/apply': ['Apply to Compete', 'Show your talent: apply to become a contestant on BFOUNDATION.RW.'],
  '/nominate': ['Nominate Someone', 'Know someone who deserves recognition? Nominate them for a BFOUNDATION.RW award.'],
  '/community-nominations': ['Community Nominations', 'See who the community has nominated and help them become an official nominee.'],
  '/how-to-vote': ['How to Vote', 'Step by step: how to vote for free or with Mobile Money on BFOUNDATION.RW.'],
  '/sponsors': ['Sponsors and Partners', 'The companies supporting talent in Rwanda with BFOUNDATION.RW. Become a sponsor.'],
  '/about': ['About Us', 'BFOUNDATION.RW recognizes excellence and empowers potential across Rwanda.'],
  '/contact': ['Contact Us', 'Get in touch with the BFOUNDATION.RW team.'],
};

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeo(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = PAGES[path];
  let title = NAME;
  if (page) title = path === '/' ? page[0] : `${page[0]} | ${NAME}`;
  document.title = title;
  setMeta('name', 'robots', page ? 'index, follow' : 'noindex');

  const canonical = document.head.querySelector('link[rel="canonical"]');
  if (!page) {
    canonical?.remove();
    return;
  }
  const url = `${SITE_URL}${path}`;
  const link = canonical ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' }));
  link.href = url;
  setMeta('name', 'description', page[1]);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', page[1]);
  setMeta('property', 'og:url', url);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', page[1]);
}

import { readFileSync } from 'node:fs';
import { site, menu, pages, home, experience, about, achievements, skills, contact, projects } from './content.js';
import { ticket } from './ticket.js';

const art = (name) => readFileSync(new URL(`./art/${name}.svg`, import.meta.url), 'utf8');
const rootOf = (page) => (page === 'home' ? './' : page.startsWith('work/') ? '../../' : '../');
const projectOf = (page) => projects.findIndex((p) => `work/${p.slug}` === page);

// The published site never shows a CV button that leads nowhere.
const showCv = site.cv || !site.url;

// Home starts at its gate. If the scripts never arrive, the plain page shows instead.
const LOADING = ";else{document.documentElement.classList.add('loading');window.loadingGuard=setTimeout(()=>document.documentElement.classList.remove('loading','js'),25000)}";

export function head(page) {
  const project = projects[projectOf(page)];
  const { title, description } = project
    ? { title: `${project.title.replace('&', '&amp;')} | ${site.name}`, description: project.description }
    : pages[page];
  return `
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${site.name}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    ${site.url ? `<meta property="og:image" content="${site.url}images/share.jpg" /><meta name="twitter:card" content="summary_large_image" />` : ''}
    ${site.url ? `<link rel="canonical" href="${site.url}${page === 'home' ? '' : `${page}/`}" />` : '<meta name="robots" content="noindex" />'}
    <meta name="theme-color" content="#050505" />
    <meta name="color-scheme" content="dark" />
    <script>document.documentElement.classList.add('js');if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')document.documentElement.classList.add('returning')${page === 'home' ? LOADING : ''}</script>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preload" href="/src/fonts/allo-text.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/src/fonts/instrument-serif-italic.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/src/styles/main.css" />
    <script type="module" src="/src/main.js"></script>
  `;
}

const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17.5M13.5 5l7 7-7 7"/></svg>';

// The header's petri dish: a ring that fills with reading, and five bacteria in Earth's colours.
const dish = `<span class="mark-dish" aria-hidden="true">
        <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22.5"/><circle class="mark-read" cx="24" cy="24" r="22.5" pathLength="1"/></svg>
        <svg class="mark-cells" viewBox="0 0 48 48"><g><path stroke="#f0543f" d="M15.5 15.500l6 4"/><path class="tail" stroke="#f0543f" d="M12.5 13.500c-1.5-1-1.5 1-3.2 1.6"/></g><g><path stroke="#3f9fe6" d="M32 13.500l1.5 6.5"/></g><g fill="#67b52c"><circle cx="30" cy="30" r="3.2"/><circle cx="35" cy="27.8" r="3.2"/><circle cx="34" cy="33" r="3.2"/></g><g><path stroke="#f1f3ed" d="M21 36.500l5-1.5"/></g><g><path stroke="#e6a245" stroke-width="4" d="M12 26c1.5-2 3 1.5 1.8 3.200s.4 4 2.4 2.6"/></g></svg>
      </span>`;

// Headings close on one word in italic.
const safe = (text) => text.replace('&', '&amp;');
const styled = (title) => safe(title).replace(/\S+$/, '<em>$&</em>');

function header(page) {
  const root = rootOf(page);
  const project = projectOf(page);
  const mark =
    project >= 0
      ? `<a class="back-link" href="${root}works/?project=${projects[project].slug}">${arrow}<span>Works</span></a>
      <span class="project-number">${project + 1}/${projects.length}</span>`
      : page === 'works'
      ? `<h1 class="boxed-heading"><a href="${root}works/" aria-label="All Works"><span>All</span> <strong>Works</strong></a></h1>`
      : `<a class="wordmark" href="${root}" aria-label="${site.name} home">${dish}<span class="mark-words" aria-hidden="true"><span>${about.name[0]} <em>${about.name[1]}</em></span><em>${home.title.join('')} ${home.role}</em></span></a>`;
  const links = menu
    .map(
      (item, i) =>
        `<a class="menu-link" style="--i:${i}" href="${root}${item.to}"${item.page === (project >= 0 ? 'works' : page) ? ' aria-current="page"' : ''}><span class="roll"><span>${item.label}</span><em aria-hidden="true">${item.label}</em></span></a>`,
    )
    .join('\n');
  return `
    <div class="menu-shade" aria-hidden="true"></div>
    <header class="site-header">
      ${mark}
      <div class="menu-space">
        <div class="menu" id="menu">
          <button class="menu-button" type="button" aria-label="Open menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="menu-links">
            <span class="menu-word" aria-hidden="true"><span>Menu</span><span>Close</span></span>
            <span class="menu-lines" aria-hidden="true"><i></i><i></i><i></i></span>
          </button>
          <nav class="menu-links" id="menu-links" aria-label="Main navigation" inert>
            ${links}
          </nav>
        </div>
      </div>
    </header>`;
}

const icons = {
  linkedin: '<path d="M3.3 9.1h3.6V21H3.3zM5.1 3.1a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2M9.1 9.1h3.5v1.7c.6-1.1 1.8-2 3.6-2 3.6 0 4.5 2.3 4.5 5.5V21h-3.6v-6c0-1.6-.1-3.2-2-3.2s-2.4 1.5-2.4 3.1V21H9.1z"/>',
  orcid: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M7.4 9.2v7.6h1.5V9.2zm.75-3a.95.95 0 1 0 0 1.9.95.95 0 0 0 0-1.9M10.8 9.2v7.6h3.1c2.6 0 4-1.8 4-3.8s-1.4-3.8-4-3.8zm1.5 1.4h1.5c1.7 0 2.5 1.1 2.5 2.4s-.8 2.4-2.5 2.4h-1.5z"/>',
  scholar: '<path d="M12 3 1.5 10.2 12 17l8.4-5.4V18h2v-7.8zM5.6 14.8V18c1.5 2 3.7 3 6.4 3s4.9-1 6.4-3v-3.2L12 19z"/>',
};

const aboutPage = () => `
  <main>
    <section class="about" aria-label="About ${site.name}">
      <div class="about-grid">
        <h1 class="about-name" aria-label="${site.name}">${about.name.map((line) => `<span class="name-line" aria-hidden="true">${line}</span>`).join('')}</h1>
        <div class="about-text"><p class="about-hello">${about.hello}</p>${about.text.map((p) => `<p>${p}</p>`).join('')}</div>
        <figure class="typewriter">
          ${art('typewriter')}
          <figcaption>${about.typed.map((line) => `<span>${line}</span>`).join(' ')}</figcaption>
        </figure>
        <figure class="portrait">
          <div class="portrait-picture"><img src="${about.portrait.src}" srcset="${about.portrait.small} 640w, ${about.portrait.src} ${about.portrait.width}w" sizes="(max-width: 699px) min(100vw - 40px, 400px), (max-width: 1040px) 42vw, min(38.3vw, 620px)" alt="${about.portrait.alt}" width="${about.portrait.width}" height="${about.portrait.height}" fetchpriority="high" /></div>
        </figure>
      </div>
    </section>
    <section class="achievements" id="achievements" aria-labelledby="achievements-title">
      <h2 class="boxed-heading" id="achievements-title"><span>Key</span> <strong>Achievements</strong></h2>
      <div class="award-stage">
      <ul class="award-list">
        ${achievements.map((a) => `<li class="award" data-shape="${a.shape}"><span class="award-result">${a.result}</span><h3>${a.title}</h3><p>${a.event}</p></li>`).join('\n')}
      </ul>
      <div class="dish" aria-hidden="true"><canvas></canvas></div>
      </div>
    </section>
  </main>`;

// Months since January 2000, so roles can sit to scale on the ruler.
const monthOf = (text) => { const [y, m] = text.split('-').map(Number); return (y - 2000) * 12 + m - 1; };

function experiencePage() {
  const { label, heading, text, now, roles, end } = experience;
  const root = rootOf('experience');
  const more = (link) => (link ? `<a class="role-more" href="${root}${link.to}"><span>${safe(link.label)}</span>${arrow}</a>` : '');
  const start = monthOf(roles[0].from);
  const today = new Date();
  const span = (today.getFullYear() - 2000) * 12 + today.getMonth() + 1 - start; // the browser brings this up to date
  const lead = roles.at(-1);
  // A role that begins before an earlier one ends moves down a row.
  let busy = 0;
  const rods = roles.map((role) => {
    const from = monthOf(role.from) - start;
    const to = role.to ? monthOf(role.to) - start + 1 : span;
    const low = from < busy;
    if (!low) busy = to;
    return `<a class="rod${low ? ' low' : ''}" href="#${role.id}" data-from="${from}" style="--from:${from};--to:${role.to ? to : 'var(--span)'}"><span class="sr-only">${role.title}, ${role.dates}</span></a>`;
  });
  const years = Array.from({ length: 8 }, (_, i) => `<span style="--from:${8 + i * 12}">${2025 + i}</span>`);
  return `
  <main class="trail">
    <canvas class="culture" aria-hidden="true"></canvas>
    <section class="trail-top" aria-labelledby="trail-title">
      <p class="trail-label">${label}</p>
      <h1 id="trail-title"><span class="line"><span>${heading[0]}</span></span> <span class="line"><em>${heading[1]}</em></span></h1>
      <div class="trail-text"><p>${text}</p><a class="trail-now" href="#${lead.id}"><em>${now}</em><span>${lead.title}</span>${arrow}</a></div>
      <div class="plate" aria-hidden="true"></div>
    </section>
    <nav class="ruler" aria-label="Roles by date" data-start="${start}" style="--span:${span}">
      <div class="ruler-years" aria-hidden="true"><span style="--from:0">2024</span>${years.join('')}</div>
      ${rods.join('\n      ')}
      <span class="ruler-now" aria-hidden="true"><span class="ruler-month"></span></span>
    </nav>
    <ol class="roles">
      ${roles
        .map((role) => `<li class="role" id="${role.id}">
        <div class="colony" data-colony="${role.colony}" data-size="${role.size}" aria-hidden="true"></div>
        <div class="role-text">
          <p class="role-dates">${role.dates}</p>
          <h2>${role.title.replace(/\S+$/, '<span class="turn">$&</span>')}</h2>
          <p class="role-place">${safe(role.place).replace(/ICMR–National/, 'ICMR&#8288;–&#8288;National')}</p>
          <p class="role-about">${role.text}</p>
          <ul class="role-tags" aria-label="Details">${role.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
          ${more(role.more)}
        </div>
      </li>`)
        .join('\n      ')}
    </ol>
    <section class="trail-end" aria-labelledby="trail-end-title">
      <h2 id="trail-end-title">${styled(end.heading)}</h2>
      <div><p>${end.text}</p>${more(end.more)}</div>
      ${ticket({ label: 'Contact me', icon: 'mail', href: `${root}contact/`, name: `Contact ${site.name}` })}
    </section>
  </main>`;
}

const skillsPage = () => `
  <main>
    <section class="skills" aria-labelledby="skills-title">
      <h1 class="sr-only" id="skills-title">Laboratory skills</h1>
      <div class="skill-list">
        ${skills
          .map((s, i) => {
            const n = i + 1;
            const sizes = 'sizes="(max-width: 767px) 92vw, min(75vh, 65vw)" width="1086" height="1448"';
            // Only the open picture loads at once; the script fetches the others when needed.
            const image = i
              ? `<img data-srcset="../images/skills/${s.image}-648.webp 648w, ../images/skills/${s.image}.webp 1086w" ${sizes} alt="${s.alt}" />`
              : `<img src="/images/skills/${s.image}.webp" srcset="/images/skills/${s.image}-648.webp 648w, /images/skills/${s.image}.webp 1086w" ${sizes} alt="${s.alt}" fetchpriority="high" />`;
            return `<article class="skill"${i ? '' : ' data-open'}>
          <h2><button type="button" id="skill-${n}" aria-controls="skill-panel-${n}" aria-expanded="${!i}"><span class="skill-name">${s.name}</span><span class="skill-number">Skill ${n}</span></button></h2>
          <div class="skill-panel" id="skill-panel-${n}" role="region" aria-labelledby="skill-${n}"${i ? ' inert' : ''}>
            <div class="skill-art">${image}
              <div class="skill-copy"><p>${s.text}</p><ul>${s.tags.map((t) => `<li>${t}</li>`).join('')}</ul></div>
            </div>
          </div>
        </article>`;
          })
          .join('\n')}
      </div>
    </section>
  </main>`;

// A rotary dial, 500 across: numbers that stay, a plate of holes that turns, and the finger stop.
// The petri dish sits in the middle.
const onDial = (turn, r) => `${(250 + r * Math.sin((turn * Math.PI) / 180)).toFixed(1)} ${(250 - r * Math.cos((turn * Math.PI) / 180)).toFixed(1)}`;
function dial(count) {
  const places = Array.from({ length: 10 }, (_, i) => 60 - 30 * i);
  const round = (at, r) => { const [x, y] = at.split(' ').map(Number); return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`; };
  return `<div class="dial" aria-hidden="true">
          <svg viewBox="0 0 500 500">
            <defs><linearGradient id="dial-metal" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#e4e6e0"/><stop offset=".55" stop-color="#b4b8b2"/><stop offset="1" stop-color="#868b86"/></linearGradient></defs>
            <circle class="dial-bed" cx="250" cy="250" r="247"/>
            <g class="dial-numbers">${places.map((turn, i) => { const [x, y] = onDial(turn, 183).split(' '); return `<text x="${x}" y="${y}"${i < count ? ` data-line="${i}"` : ''}>${(i + 1) % 10}</text>`; }).join('')}</g>
            <g class="dial-plate">
              <path class="dial-metal" fill-rule="evenodd" d="${round('250 250', 232)}${round('250 250', 126)}${places.map((turn) => round(onDial(turn, 183), 28)).join('')}"/>
              ${places.map((turn) => `<path class="dial-rim" d="${round(onDial(turn, 183), 28)}"/>`).join('')}
            </g>
            <path class="dial-stop" d="M${onDial(113, 243)}L${onDial(113, 178)}L${onDial(119, 164)}"/>
          </svg>
          <div class="dial-dish"><canvas></canvas></div>
        </div>`;
}

const contactLines = contact.lines.list.map((line) => ({
  ...line,
  to: line.icon ? site.links.find((l) => l.icon === line.icon)?.to : projects.find((p) => p.slug === line.project)?.button.link,
})).filter((line) => line.to); // a line without an address is not shown

const contactPage = () => `
  <main>
    <section class="contact" aria-labelledby="contact-title">
      <div class="contact-grid">
        <div class="contact-copy">
          <p class="contact-intro">${contact.intro}</p>
          <h1 id="contact-title">${contact.heading.map((line) => `<span>${line}</span>`).join(' ')}</h1>
          <p class="contact-text">${contact.text}</p>
          <div class="contact-actions">
            ${ticket({ label: 'Send Mail', icon: 'mail', href: `mailto:${site.email}`, name: `Send mail to ${site.name}` })}
            ${showCv ? ticket({ label: 'View CV', icon: 'file', href: site.cv && rootOf('contact') + site.cv, name: site.cv ? 'View CV' : 'View CV, coming soon', external: true }) : ''}
          </div>
        </div>
        <div class="phone" role="img" aria-label="A hand in a lab coat lifting the receiver of an old telephone">${art('telephone')}</div>
        <nav class="contact-links" aria-label="${site.name} online">
          ${site.links.map((l) => `<a href="${l.to.replace(/&/g, '&amp;')}" target="_blank" rel="noopener noreferrer" aria-label="${l.label}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[l.icon]}</svg><span aria-hidden="true">${l.label}</span></a>`).join('')}
          <a href="#lines" aria-label="Direct lines, further down"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.500a10.500 10.500 0 1 1 0 21 10.500 10.500 0 0 1 0-21M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M15.300 4.100a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400M8.700 4.100a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400M5 9.400a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400M7 15.200a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400M12.600 17a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400"/></svg><span aria-hidden="true">Direct lines</span></a>
        </nav>
      </div>
    </section>
    <section class="lines" id="lines" aria-labelledby="lines-title">
      <h2 class="boxed-heading" id="lines-title"><span>${contact.lines.title[0]}</span> <strong>${contact.lines.title[1]}</strong></h2>
      <div class="line-stage">
        <ol class="line-list">
          ${contactLines.map((l) => `<li class="line" data-shape="${l.shape}"><a href="${l.to.replace(/&/g, '&amp;')}" target="_blank" rel="noopener noreferrer"><span class="line-kind">${l.kind}</span><span class="line-name">${l.title}</span><span class="line-detail">${l.detail}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12"/></svg><span class="sr-only">, opens in a new tab</span></a></li>`).join('\n          ')}
        </ol>
        ${dial(contactLines.length)}
      </div>
    </section>
  </main>`;

const star = '<svg viewBox="0 0 36 16" aria-hidden="true"><path d="M0 7.4h24v1.2H0z"/><path d="M27 0c.9 5.6 2.4 7.1 9 8-6.6.9-8.1 2.4-9 8-.9-5.6-2.4-7.1-9-8 6.6-.9 8.1-2.4 9-8z"/></svg>';

// width and height are the size of every project picture.
const picture = ([name, alt], cover) => `
        <figure class="project-figure">
          <div class="project-frame"><button type="button" class="project-picture" aria-label="Enlarge picture: ${alt}"><img src="/images/work/${name}.webp" srcset="/images/work/${name}-800.webp 800w, /images/work/${name}.webp 1600w" sizes="(max-width: 960px) 93vw, (min-width: 2240px) 1840px, 84vw" alt="${alt}" width="1600" height="870" ${cover ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} /></button></div>
        </figure>`;

function projectButton({ type, link, label = 'Read paper' } = {}) {
  if (type === 'cv' && showCv) return ticket({ label: 'View CV', icon: 'file', href: site.cv && `../../${site.cv}`, name: site.cv ? 'View CV' : 'View CV, coming soon', external: true });
  if (type === 'paper' && link) return ticket({ label, icon: 'file', href: link, external: true });
  return '';
}

// Keeps "IL-8" and date ranges from splitting at the end of a line.
const keep = (text) => text.replace(/IL-8|host–pathogen/g, '<span class="keep">$&</span>').replace(/ – /g, '&nbsp;–&nbsp;');

function projectPage(index) {
  const p = projects[index];
  const next = projects[(index + 1) % projects.length];
  const [cover, ...gallery] = p.pictures;
  const button = projectButton(p.button);
  return `
  <main class="project">
    <div class="reading-line" aria-hidden="true"></div>
    <article>
      ${picture(cover, true)}
      <div class="project-info">
        <header class="project-heading">
          <h1>${styled(p.title)}</h1>
          ${button && `<div class="project-actions">${button}</div>`}
        </header>
        <div class="project-byline">
          <ul class="project-tags" aria-label="Topics">${p.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
          <p class="project-credit"><span>${p.credit[0]}${star}</span> ${p.credit[1]}</p>
        </div>
        <div class="project-copy">
          <div>
            <p class="project-lead">${keep(p.lead)}</p>
            <p class="project-intro">${keep(p.intro)}</p>
          </div>
          <div class="project-panels">
            ${p.panels
              .map(([title, text], i) => `<details name="project" style="--i:${i}"${i ? '' : ' open'}><summary>${title}</summary><div class="panel-text">${text.map((t) => `<p>${keep(t)}</p>`).join('')}</div></details>`)
              .join('\n            ')}
          </div>
        </div>
      </div>
      ${gallery.length ? `<div class="project-gallery" role="group" aria-label="${p.title.replace('&', '&amp;')} gallery">${gallery.map((g) => picture(g)).join('')}</div>` : ''}
    </article>
    <footer class="project-footer">
      <a class="next-project" href="../${next.slug}/" aria-label="Next project, ${next.title.replace('&', '&amp;')}">
        <span class="next-title">${styled(next.title)}</span>
        ${ticket({ label: 'Next Project', icon: 'globe', inside: true })}
      </a>
      <a class="back-top" href="#top">Back to top ${arrow}</a>
    </footer>
    <dialog class="viewer" aria-label="Project picture">
      <img alt="" />
      <div>
        <button type="button" data-step="-1" aria-label="Previous picture">${arrow}</button>
        <span aria-live="polite"></span>
        <button type="button" data-step="1" aria-label="Next picture">${arrow}</button>
        <button type="button" data-close aria-label="Close picture">Close</button>
      </div>
    </dialog>
  </main>`;
}

// On Works, a project with a publication gives its last tag's place to a link to it.
function captionTags({ tags, button: { type, link, label = 'Read paper' } = {} }) {
  const paper = type === 'paper' && link;
  const items = (paper ? tags.slice(0, -1) : tags).map((t) => `<li>${t}</li>`);
  if (paper) items.push(`<li class="caption-link"><a href="${link}" target="_blank" rel="noopener noreferrer">${label}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12"/></svg><span class="sr-only">, opens in a new tab</span></a></li>`);
  return items.join('');
}

const worksPage = () => `
  <main>
    <section class="spiral" aria-roledescription="carousel" aria-label="All projects">
      <div class="stage">
        <canvas aria-hidden="true"></canvas>
        ${projects
          .map((p, i) => {
            const name = p.pictures[0][0];
            return `<a class="sheet" href="../work/${p.slug}/" data-project="${p.slug}" aria-label="${safe(p.title)}, ${i + 1} of ${projects.length}" draggable="false" hidden><img data-srcset="../images/work/${name}-800.webp 800w, ../images/work/${name}.webp 1600w" alt="" width="1600" height="870" draggable="false" /></a>
        <div class="sheet-notes" aria-hidden="true" hidden><span class="sheet-count">${i + 1}/${projects.length}</span><span class="sheet-credit"><span>${p.credit[0]}${star}</span> <span>${p.credit[1]}</span></span></div>`;
          })
          .join('\n        ')}
      </div>
      <p class="sr-only">Scroll, swipe or use the arrow keys to browse. Open the front picture to view the project.</p>
      <p class="sr-only spiral-status" aria-live="polite"></p>
      ${projects
        .map((p, i) => `<article class="caption${i ? '' : ' on'}">
        <div class="caption-top">
          <h2><a href="../work/${p.slug}/">${styled(p.title)}</a></h2>
          ${ticket({ label: 'View Project', icon: 'globe', href: `../work/${p.slug}/`, name: `View project: ${safe(p.title)}` })}
        </div>
        <p class="sr-only">${p.credit.join(': ')}</p>
        <ul aria-label="Topics">${captionTags(p)}</ul>
        <p class="caption-text">${keep(p.intro)}</p>
      </article>`)
        .join('\n      ')}
    </section>
  </main>`;

const gate = () => `
  <div class="gate">
    <canvas class="gate-cells" aria-hidden="true"></canvas>
    <div class="gate-middle">
      <p class="gate-name">${site.name}</p>
      <p class="gate-role">${home.title.join('')} ${home.role}</p>
      <button class="gate-disc" type="button" disabled>
        <span class="gate-ring" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></span>
        <span class="gate-count" aria-hidden="true">0</span><span class="gate-enter">${home.gate.enter}</span>
      </button>
      <p class="gate-hint"><span class="with-mouse">${home.gate.mouse}</span><span class="with-touch">${home.gate.touch}</span><span class="gate-after">${home.gate.after}</span></p>
    </div>
  </div>`;

const homePage = () => `
  ${gate()}
  <main class="home-track"><div class="home">
    <h1 class="home-title"><span>${home.title[0]}</span><span>${home.title[1]}</span> <span class="home-role">${home.role}</span></h1>
    <p class="home-line">${keep(home.line)}</p>
    <div class="home-stage">
      <div class="home-globe"><picture><source media="(min-width: 1100px)" srcset="./images/home/still-wide.webp" /><img class="home-still" fetchpriority="low" src="./images/home/still.webp" alt="Cartoon of Raghav in a lab coat, standing on top of Earth" width="1600" height="1349" /></picture></div>
    </div>
    <p class="sr-only home-status" role="status"></p>
  </div></main>`;

const main = {
  home: homePage,
  works: worksPage,
  experience: experiencePage,
  about: aboutPage,
  skills: skillsPage,
  contact: contactPage,
};

export const body = (page) => header(page) + (main[page]?.() ?? projectPage(projectOf(page)));

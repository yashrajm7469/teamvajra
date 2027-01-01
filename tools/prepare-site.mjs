// Refresh search metadata and subresource integrity after a release or domain change.
// Run with Node 18 or newer. No packages or network requests are needed.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const checking = process.argv.includes('--check');
const pages = ['index.html', 'play.html', 'sponsors.html', 'reels.html'];
const pending = new Map();
let base = 'https://yashrajm7469.github.io/teamvajra/';
if (existsSync(join(root, 'CNAME'))) {
  const host = read('CNAME').trim().toLowerCase();
  if (host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
    throw Error('CNAME must contain only the verified domain name.');
  }
  base = 'https://' + host + '/';
}
const canonical = name => base + (name === 'index.html' ? '' : name);
const team = { '@id': base + '#organization' };
const site = { '@id': base + '#website' };
const image = base + 'assets/images/share.jpg';
const imageAlt = 'Team Vajra go-kart racing team of Pravara Rural Engineering College, Loni';
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
function metadata(name, title, description) {
  const url = canonical(name);
  const page = {
    '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description,
    inLanguage: 'en-IN', isPartOf: site, about: team, image
  };
  const graph = [page];
  if (name === 'index.html') {
    graph.push({
      '@type': 'SportsTeam', ...team, name: 'Team Vajra', url: base, sport: 'Kart racing',
      logo: base + 'assets/images/crest.webp', image,
      description: 'Student go-kart team of the Department of Mechanical Engineering at Pravara Rural Engineering College, Loni, Maharashtra.',
      parentOrganization: {'@type': 'CollegeOrUniversity', name: 'Pravara Rural Engineering College, Loni'},
      sameAs: ['https://www.instagram.com/vajra_motorsport/', 'https://www.youtube.com/@officialteamvajra']
    }, {'@type': 'WebSite', ...site, name: 'Team Vajra', url: base, publisher: team, inLanguage: 'en-IN'});
    page.mainEntity = team;
  } else if (name === 'play.html') {
    page.mainEntity = {
      '@type': 'VideoGame', name: 'Vajra Sprint', url, genre: 'Racing', description,
      gamePlatform: 'Web browser', publisher: team, isAccessibleForFree: true
    };
  }
  const schema = JSON.stringify({'@context':'https://schema.org','@graph':graph}, null, 2)
    .replaceAll('<', '\\u003c').replaceAll('\n', '\n  ');
  return [
    '<link rel="canonical" href="' + url + '">',
    '<meta name="robots" content="index,follow,max-image-preview:large">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Team Vajra">',
    '<meta property="og:locale" content="en_IN">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:title" content="' + escape(title) + '">',
    '<meta property="og:description" content="' + escape(description) + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta property="og:image:type" content="image/jpeg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="' + imageAlt + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + escape(title) + '">',
    '<meta name="twitter:description" content="' + escape(description) + '">',
    '<meta name="twitter:image" content="' + image + '">',
    '<meta name="twitter:image:alt" content="' + imageAlt + '">',
    '<script type="application/ld+json">\n  ' + schema + '\n  </script>'
  ].join('\n  ');
}

// Keep the preload URL and integrity value identical to the actual script.
function pinAssets(html) {
  return html.replace(/<(?:script|link)\b[^>]*>/g, tag => {
    const ref = tag.match(/(?:href|src)="((?:css|js)\/[\w.-]+\.(?:css|js))(?:\?[^"]*)?"/);
    if (!ref) return tag;
    const bytes = readFileSync(join(root, ref[1]));
    const digest = createHash('sha384').update(bytes).digest();
    const version = digest.toString('hex').slice(0, 12);
    return tag.replace(/ integrity="[^"]*"/g, '')
      .replace(ref[0], ref[0].split('"')[0] + '"' + ref[1] + '?v=' + version + '"')
      .replace(/>$/, ' integrity="sha384-' + digest.toString('base64') + '">');
  });
}

for (const name of pages) {
  const html = read(name);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)">/)[1];
  const region = /<!-- Search and sharing -->[\s\S]*?<!-- End search and sharing -->/;
  if (!region.test(html)) throw Error('Missing metadata markers in ' + name);
  const data = metadata(name, title, description);
  pending.set(name, pinAssets(html.replace(region, () =>
    '<!-- Search and sharing -->\n  ' + data + '\n  <!-- End search and sharing -->')));
}
pending.set('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map(p => '  <url><loc>' + canonical(p) + '</loc></url>').join('\n') + '\n</urlset>\n');
pending.set('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + base + 'sitemap.xml\n');
for (const [name, text] of pending) {
  if (existsSync(join(root, name)) && read(name) === text) continue;
  if (checking) throw Error('Stale metadata or assets in ' + name + '. Run node tools/prepare-site.mjs');
  writeFileSync(join(root, name), text);
}
console.log('Checked four pages, sitemap, robots.txt and linked scripts and styles for', base);

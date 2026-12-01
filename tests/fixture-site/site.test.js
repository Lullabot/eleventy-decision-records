import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'node-html-parser';
import { build, byUrl, inputWith } from './helpers.js';

test('practice areas without decisions are hidden', async () => {
  const plugin = {
    dirs: { decisions: 'adrs' },
    practiceAreas: [{ name: 'Accessibility', icon: 'accessibility' }],
  };
  const link = /href="\/practice-areas\/accessibility\/"/;

  const empty = await build({ plugin });
  assert.equal(byUrl(empty, '/practice-areas/accessibility/').length, 0);
  assert.doesNotMatch(byUrl(empty, '/')[0].content, link);
  assert.equal(byUrl(empty, '/practice-areas/engineering/').length, 1);

  const input = inputWith({
    'adrs/20260101-accessible-forms.md':
      '---\ndate: 2026-01-01\ntitle: Accessible forms\npracticeArea: Accessibility\nstatus: accepted\n---\nBody',
  });
  const used = await build({ input, plugin });
  assert.equal(byUrl(used, '/practice-areas/accessibility/').length, 1);
  assert.match(byUrl(used, '/')[0].content, link);
});

test('practice areas that are not configured are left out', async () => {
  const pages = await build({
    plugin: {
      dirs: { decisions: 'adrs' },
      'override:practiceAreas': [{ name: 'Design', icon: 'palette' }],
      feeds: [{ type: 'rss', path: '/rss.xml' }],
    },
  });
  const urls = new Set(pages.map((page) => page.url));
  const linked = new Set(
    pages.flatMap((page) =>
      [...page.content.matchAll(/href="(\/practice-areas\/[^"]*)"/g)].map(
        (match) => match[1],
      ),
    ),
  );
  assert.deepEqual([...linked], ['/practice-areas/design/']);
  assert.ok(urls.has('/practice-areas/design/'));

  const meta = (url) =>
    parse(byUrl(pages, url)[0].content)
      .querySelectorAll('.adr-detail-meta dt')
      .map((dt) => dt.text);
  assert.ok(
    meta('/adrs/20230801-typography-specimen/').includes('Practice Area'),
  );
  assert.ok(
    !meta('/adrs/20241126-faucibus-scelerisque-eleifend/').includes(
      'Practice Area',
    ),
  );

  const tags = parse(byUrl(pages, '/adrs/')[0].content)
    .querySelectorAll('.adr-meta .tag')
    .map((tag) => tag.text);
  assert.ok(tags.includes('Design'));
  assert.ok(!tags.includes('Strategy'));

  for (const url of ['/feed.xml', '/rss.xml']) {
    const { content } = byUrl(pages, url)[0];
    assert.match(content, /Design/, url);
    assert.doesNotMatch(content, /Strategy|Engineering/, url);
  }
});

test('topics index drops its practice area column without any', async () => {
  const headings = (pages) =>
    parse(byUrl(pages, '/topics/')[0].content)
      .querySelectorAll('.index-table th')
      .map((th) => th.text.trim());
  assert.deepEqual(headings(await build()), [
    'Topic',
    'Decisions',
    'Practice Areas',
  ]);
  const plugin = { dirs: { decisions: 'adrs' }, 'override:practiceAreas': [] };
  const pages = await build({ plugin });
  assert.deepEqual(headings(pages), ['Topic', 'Decisions']);
  for (const page of pages) {
    assert.doesNotMatch(page.content, /practice-areas\//, page.url);
  }
});

test('decision pages show their status and context', async () => {
  const pages = await build();
  const adr = (url) => parse(byUrl(pages, url)[0].content);
  const status = (doc) =>
    doc.querySelector('.adr-detail-meta .adr-status').text.trim();

  const deprecated = adr('/adrs/20241126-faucibus-scelerisque-eleifend/');
  assert.equal(status(deprecated), 'deprecated');
  assert.ok(deprecated.querySelector('.adr-status--deprecated'));
  assert.equal(
    deprecated.querySelector('h1 + .page-description').text,
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  );

  const accepted = adr('/adrs/20230801-typography-specimen/');
  assert.equal(status(accepted), 'accepted');
  assert.ok(accepted.querySelector('.adr-status--accepted'));
});

test('context renders inline markdown', async () => {
  const pages = await build();
  const link = 'a[href="https://commonmark.org/"]';
  const adr = parse(
    byUrl(pages, '/adrs/20230801-typography-specimen/')[0].content,
  );
  const description = adr.querySelector('.page-description');
  assert.equal(description.querySelector('code').text, 'h1');
  assert.equal(description.querySelector(link).text, 'Markdown');

  for (const url of [
    '/adrs/',
    '/topics/lorem/',
    '/contributors/magna-aliqua/',
  ]) {
    const listing = parse(byUrl(pages, url)[0].content);
    assert.ok(listing.querySelector(`.adr-context ${link}`), url);
  }
});

test('bare URLs are linked, filenames are not', async () => {
  const pages = await build();
  const adr = parse(
    byUrl(pages, '/adrs/20230801-typography-specimen/')[0].content,
  );
  const paragraph = adr
    .querySelectorAll('.adr-content p')
    .find((p) => p.text.includes('README.md'));
  assert.deepEqual(
    paragraph.querySelectorAll('a').map((a) => a.getAttribute('href')),
    ['https://www.lullabot.com/'],
  );
});

test('pages carry canonical and link preview metadata', async () => {
  const head = (pages, url) =>
    parse(byUrl(pages, url)[0].content).querySelector('head');
  const meta = (doc, key) =>
    doc
      .querySelector(`meta[name="${key}"], meta[property="${key}"]`)
      ?.getAttribute('content');
  const base = 'https://decisions.example.com';
  const context =
    'Exercises the prose styles real decision records rely on, from h1 to h6 and each inline element Markdown or raw HTML can produce.';

  const withImage = await build({
    plugin: {
      dirs: { decisions: 'adrs' },
      site: { url: `${base}/`, image: '/images/share.png' },
    },
  });
  const adr = head(withImage, '/adrs/20230801-typography-specimen/');
  const adrUrl = `${base}/adrs/20230801-typography-specimen/`;
  assert.equal(
    adr.querySelector('link[rel="canonical"]').getAttribute('href'),
    adrUrl,
  );
  assert.equal(meta(adr, 'description'), context);
  assert.equal(meta(adr, 'og:description'), context);
  assert.equal(meta(adr, 'og:url'), adrUrl);
  assert.equal(meta(adr, 'og:type'), 'article');
  assert.equal(meta(adr, 'og:image'), `${base}/images/share.png`);
  assert.equal(meta(adr, 'twitter:card'), 'summary_large_image');

  const listing = head(withImage, '/adrs/');
  assert.equal(meta(listing, 'og:type'), 'website');
  assert.equal(
    meta(listing, 'description'),
    'A complete list of architectural decision records',
  );

  const withoutImage = head(await build(), '/');
  assert.equal(meta(withoutImage, 'og:image'), undefined);
  assert.equal(meta(withoutImage, 'twitter:card'), 'summary');
});

test('site icon links to the organization homepage', async () => {
  const logo = (pages) =>
    parse(byUrl(pages, '/')[0].content)
      .querySelector('.site-nav > a')
      .getAttribute('href');

  assert.equal(logo(await build()), 'https://www.lullabot.com/');
  const plugin = { dirs: { decisions: 'adrs' }, site: { homepage: '' } };
  assert.equal(logo(await build({ plugin })), '/');
});

const custom = {
  dirs: { decisions: 'adrs' },
  site: {
    organization: 'Example Org',
    homepage: 'https://www.example.com/',
    legalName: 'Example, Inc.',
    license: '',
    language: 'fr-CA',
    title: 'Choices',
    description: 'Why we chose what we chose',
    icon: 'psychology',
    'override:social': [
      { label: 'GitHub', url: 'https://github.com/example', icon: 'github' },
      { label: 'Feed', url: '{feed}', icon: 'rss_feed' },
    ],
  },
  navigation: {
    'override:primary': [
      { label: 'Decisions', url: '/{decisions}/', icon: 'verified' },
    ],
    utility: [
      { label: 'Handbook', url: 'https://handbook.example.com/', icon: 'book' },
    ],
  },
  'override:practiceAreas': [{ name: 'Design', icon: 'palette' }],
};

let builds;
async function defaultAndCustom() {
  builds ??= Promise.all([build(), build({ plugin: custom })]);
  const [defaults, modified] = await builds;
  const html = (pages, url) => parse(byUrl(pages, url)[0].content);
  return {
    defaults,
    modified,
    home: html(modified, '/'),
    defaultHome: html(defaults, '/'),
    about: html(modified, '/about/'),
  };
}

test('site metadata sets the page head', async () => {
  const { home, about } = await defaultAndCustom();
  assert.equal(home.querySelector('html').getAttribute('lang'), 'fr-CA');
  assert.equal(home.querySelector('title').text, 'Choices — Example Org');
  assert.equal(about.querySelector('title').text, 'About — Example Org');
  assert.equal(home.querySelector('h1').text, 'Choices');
  assert.equal(
    home.querySelector('meta[name="description"]').getAttribute('content'),
    'Why we chose what we chose',
  );
  assert.equal(
    home.querySelector('link[rel="alternate"]').getAttribute('title'),
    'Choices (Atom)',
  );
});

test('site icon changes the logo and favicon', async () => {
  const { defaults, modified, home, defaultHome } = await defaultAndCustom();
  const logo = (doc) => doc.querySelector('.site-nav > a');
  assert.equal(logo(home).getAttribute('aria-label'), 'Example Org');
  assert.equal(logo(home).getAttribute('href'), 'https://www.example.com/');
  assert.notEqual(logo(home).innerHTML, logo(defaultHome).innerHTML);
  const favicon = (pages) => byUrl(pages, '/favicon.svg')[0].content;
  assert.notEqual(favicon(modified), favicon(defaults));
});

test('footer shows the legal name and social links', async () => {
  const { home } = await defaultAndCustom();
  const footer = home.querySelector('.site-footer');
  assert.equal(
    footer.querySelector('p').text.replace(/\s+/g, ' ').trim(),
    `© ${new Date().getFullYear()} Example, Inc.`,
  );
  assert.deepEqual(
    footer
      .querySelectorAll('.social-links a')
      .map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')]),
    [
      ['GitHub', 'https://github.com/example'],
      ['Feed', '/feed.xml'],
    ],
  );
});

test('navigation and practice areas can be replaced or extended', async () => {
  const { modified, home } = await defaultAndCustom();
  const [primary, areas, utility] = home
    .querySelectorAll('.site-nav .menu > ul')
    .map((list) =>
      list
        .querySelectorAll('a')
        .map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')]),
    );
  assert.deepEqual(primary, [['Decisions', '/adrs/']]);
  assert.deepEqual(areas, [['Design', '/practice-areas/design/']]);
  assert.deepEqual(utility, [
    ['Contributors', '/contributors/'],
    ['About', '/about/'],
    ['Handbook', 'https://handbook.example.com/'],
  ]);
  assert.equal(byUrl(modified, '/practice-areas/engineering/').length, 0);
});

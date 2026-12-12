# Customizing for Your Organization

Everything is configured through the options object passed to `addPlugin`. Your options are merged over the theme's defaults, so you only need to supply what you want to change:

```js
eleventyConfig.addPlugin(decisionRecords, {
  site: {
    organization: 'Your Organization',
    url: 'https://decisions.example.com/',
  },
});
```

Merge behaviour comes from `@11ty/eleventy-utils`: objects merge deeply, and **arrays concatenate**. To replace a default array rather than append to it, prefix the key with `override:`:

```js
eleventyConfig.addPlugin(decisionRecords, {
  // Appends to the four default practice areas.
  practiceAreas: [{ name: 'Accessibility', icon: 'accessibility' }],
  // Replaces them outright.
  'override:practiceAreas': [{ name: 'Accessibility', icon: 'accessibility' }],
});
```

## Site Metadata

```js
eleventyConfig.addPlugin(decisionRecords, {
  site: {
    organization: 'Your Organization',
    homepage: 'https://www.example.com/',
    url: 'https://decisions.example.com/',
    legalName: 'Your Organization, Inc.',
    license: 'CC-BY 4.0',
    language: 'en-US',
    title: 'Decision Records',
    description: 'Documented architectural decisions for your team',
    icon: 'brand_family-fill',
    image: '/images/share.png',
    social: [
      { label: 'RSS', url: '{feed}', icon: 'rss_feed' },
      { label: 'GitHub', url: 'https://github.com/your-org', icon: 'github' },
    ],
  },
});
```

`title` and `description` name the site: they are the homepage heading, title and meta description, the fallback for any page without its own, and the title and description of each feed. `icon` is a [Material Symbols](https://fonts.google.com/icons) identifier used in the site header, where it links to `homepage`, your organization's main site. Set `homepage` to an empty string to link the icon to the decision records homepage instead. `url` is the production base URL, used to build absolute links in the feeds and each page's canonical and `og:url` tags, so set it to your own site. `image` is the picture shown when a link to the site is shared: a path on the site or a full URL, added to every page as `og:image`. Leave it out and pages are shared as a text-only card. `legalName` and `license` make up the copyright notice in the footer and the feeds; set `license` to an empty string to leave it out. `language` is a [BCP 47](https://www.rfc-editor.org/info/bcp47) tag set on `<html lang>` and on both feeds. `social` links appear in the footer, and each `icon` resolves the same way as the `{% icon %}` shortcode. The `{feed}` token in a URL is replaced with the first feed's path, and a link using it is dropped when there are no feeds (see [Feeds](#feeds)).

## Feeds

The theme publishes an Atom feed at `/feed.xml`. To add an RSS 2.0 feed next to it:

```js
eleventyConfig.addPlugin(decisionRecords, {
  feeds: [{ type: 'rss', path: '/rss.xml' }],
});
```

Since arrays concatenate, this publishes both feeds. To replace the Atom feed instead, use `'override:feeds'`; an empty list turns feeds off. Each type (`atom` or `rss`) can be listed once, and each feed needs a `path` starting with `/`. Both feeds list the newest records first. Every page's `<head>` gets a `<link rel="alternate">` for each feed, so browsers and feed readers can find them.

Each entry lists the record's `context` as its summary (rendered to HTML), one category per topic, and its practice area as a category when that area is configured. A record whose status isn't `accepted` has it prefixed to the title, as in `[deprecated] Title`. RSS labels the categories `topic` and `practiceArea` with the `domain` attribute. Atom's `scheme` must be a URL, so topics use the site's `/topics/` URL and practice areas use `/practice-areas/`. The Atom feed also includes each record's full content. Both feeds carry the same copyright notice as the footer, built from `site.legalName` and `site.license`. To change a feed's markup, add your own `feed-atom.njk` or `feed-rss.njk` to the input directory, with a `permalink`.

## Navigation

```js
eleventyConfig.addPlugin(decisionRecords, {
  navigation: {
    primary: [
      { label: 'Home', url: '/', icon: 'home-fill' },
      { label: 'All decisions', url: '/{decisions}/', icon: 'verified' },
    ],
    utility: [
      { label: 'Contributors', url: '/contributors/', icon: 'group' },
      { label: 'About', url: '/about/', icon: 'info' },
    ],
  },
});
```

The `{decisions}` token in a URL is replaced with your configured decisions directory, so the link follows if you move your records.

## Practice Areas

```js
eleventyConfig.addPlugin(decisionRecords, {
  'override:practiceAreas': [
    { name: 'Project Management', icon: 'checklist' },
    { name: 'Strategy', icon: 'lightbulb' },
    { name: 'Design', icon: 'design_services' },
    { name: 'Engineering', icon: 'settings' },
  ],
});
```

The `practiceArea` frontmatter field in each ADR must match one of these names exactly. The example uses `override:` because arrays otherwise concatenate — without it you would end up with these _plus_ the four defaults.

A practice area with no decisions yet is left out of the homepage and the navigation, and gets no page of its own. It shows up on the next build after its first decision is added, so a project can configure every area it plans to use up front.

A record whose `practiceArea` isn't configured still builds, but that area is left off its page, the listings, and the feeds, since there is no practice area page to link to. Set `'override:practiceAreas': []` to turn practice areas off for the whole site.

## Where Records Live

By default the theme looks for `<input>/decisions/*.md`. To use a different directory name:

```js
eleventyConfig.addPlugin(decisionRecords, {
  dirs: {
    decisions: 'adrs',
  },
});
```

This moves the source glob, the listing page's URL, the layout assignment, and any navigation URL using the `{decisions}` token — all together.

## Overriding Templates and Partials

Create a file with the same name in your project and the theme's version steps aside:

| To replace                                                                               | Add                                            |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| A layout (`page.njk`, `adr.njk`)                                                         | The same filename in your includes directory   |
| A page (`decisions`, `topics`, `topic`, `practice-areas`, `contributors`, `contributor`) | The same base name in your input directory     |
| The homepage or about page                                                               | `index.*` or `about.*` in your input directory |
| A partial (`site-nav`, `footer`, `recent-decisions`, `head-icons`)                       | The same filename in your includes directory   |
| Intro text on a listing page (see below)                                                 | The same filename in your includes directory   |
| A stylesheet (`tokens.css`, `layout.css`, …)                                             | `styles/<name>.css` in your includes directory |

For pages and content the extension does not matter — your `about.njk` replaces the theme's `about.md`.

### Intro Text on Listing Pages

Each decision listing page includes an empty partial between the page description and the list. Add one to your includes directory to put your own text there:

| Page                    | Partial                   | Variables                                                 |
| ----------------------- | ------------------------- | --------------------------------------------------------- |
| All decisions           | `decisions-intro.njk`     | `collections.adrs`                                        |
| Each practice area page | `practice-area-intro.njk` | `area` (`name`, `icon`), `areaAdrs`                       |
| Each topic page         | `topic-intro.njk`         | `topic` (`label`, `count`), `topicAdrs`                   |
| Each contributor page   | `contributor-intro.njk`   | `contributor` (the contributor's name), `contributorAdrs` |

The `*Adrs` variables hold that page's decision records, newest first. Page data (`title`, `description`) and the theme's global data (`site`, `navigation`, `practiceAreas`, `dirs`) are available too, along with every theme filter and shortcode. Each theme partial lists its variables in a comment at the top.

For text specific to one practice area, topic, or contributor, add a partial named after its slug in a folder of the same name: `practice-area-intro/engineering.njk`, `topic-intro/accessibility.njk`, `contributor-intro/jane-doe.njk`. It replaces the shared partial on that page only, so you can write intros for as many or as few as you like.

Write the partial as HTML. The theme wraps it in a `.page-intro` element only when it renders something, so pages without one get no extra markup.

## Branding and Styles

Overriding a stylesheet replaces the theme's file entirely rather than adding to it, so start from a copy of the theme's version.

- **Colors and design tokens** — override `styles/tokens.css`. The semantic aliases at the top (e.g. `--color-brand-primary`) are the quickest way to change the look.
- **Fonts** — add font files under `<input>/assets/fonts/` and override `styles/fonts.css` with your `@font-face` declarations, then update `--font-family-base` in your `tokens.css` override.
- **Images** — a file at the same path under `<input>/assets/` replaces the theme's copy, so `assets/images/horizontal.jpg` in your project wins over the theme's.
- **Favicon** — by default the theme draws `/favicon.svg` from `site.icon`, dark on light (light on dark in dark mode), whatever colors the icon file has. To use your own favicon pack, put its files in `<input>/assets/`, which is copied to the site root, and override the `head-icons.njk` partial with the `<link>` and `<meta>` tags your favicon generator gives you. If the pack includes a `favicon.svg`, the theme stops generating its own. A pack in a subfolder works too: `<input>/assets/favicons/` is served from `/favicons/`, so point the tags there.
- **Icons** — drop SVGs in `<input>/assets/icons/`; they are checked before the theme's icons and before Material Symbols. Use them in templates with `{% icon "icon-name" %}`. To look somewhere else entirely, pass `iconDirs` in the plugin options.

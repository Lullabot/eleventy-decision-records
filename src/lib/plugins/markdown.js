import MarkdownIt from 'markdown-it';
import markdownItAnchor from 'markdown-it-anchor';

/**
 * Configure the Markdown library with anchor links and automatic links for
 * bare URLs, and expose it to templates for single-line frontmatter values.
 */
export function markdown(eleventyConfig) {
  const mdLib = new MarkdownIt({ html: true, linkify: true }).use(
    markdownItAnchor,
  );
  // Without a scheme, filenames such as README.md would be linked as domains.
  mdLib.linkify.set({ fuzzyLink: false });
  eleventyConfig.setLibrary('md', mdLib);

  eleventyConfig.addFilter('inlineMarkdown', (value) =>
    mdLib.renderInline(String(value ?? '')),
  );
}

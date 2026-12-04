export const guideFiles = ['index.html', 'guide.css', 'guide.mjs', 'workspace.mjs', 'storage.mjs', 'session-changes.mjs', 'workspace-tour.mjs', 'wordpress-reference.mjs', 'onboarding.css', 'assistant.css', 'assistant.mjs', 'assistant-media.mjs', 'launch-check.mjs', 'reference-import.mjs', 'reference-replacement.mjs', 'migration.css', 'html2canvas.mjs', 'html2canvas-LICENSE.txt',
  'portfolio-export.mjs', 'portfolio-export.css', 'portfolio-pdf.mjs', 'hosted-reference-resources.mjs'];
export const guideSource = file => file === 'html2canvas.mjs' ? 'node_modules/html2canvas/dist/html2canvas.esm.js'
  : file === 'html2canvas-LICENSE.txt' ? 'node_modules/html2canvas/LICENSE' : 'playground/' + file;

export const landingInputs = [
  ['index.html', 'landing/index.html'],
  ['action-icons.css', 'landing/action-icons.css'],
  ['action-icons.svg', 'landing/action-icons.svg'],
  ['linen.css', 'landing/linen.css'],
  ['cloth-breeze.css', 'wp-content/themes/food-site/assets/cloth-breeze.css'],
  ['scrollbars.css', 'wp-content/themes/food-site/assets/scrollbars.css'],
  ['cafe-tablecloth.jpg', 'landing/cafe-tablecloth.jpg'],
  ['hero-honey-oak.webp', 'landing/hero-honey-oak.webp'],
  ['landing.css', 'landing/landing.css'],
  ['landing.mjs', 'landing/landing.mjs'],
  ['starter-intent.mjs', 'landing/starter-intent.mjs'],
  ['hero-film.mp4', 'landing/hero-film.mp4'],
  ['hero-film.jpg', 'landing/hero-film.jpg'],
  ['section-scroll.js', 'wp-content/themes/food-site/assets/section-scroll.js'],
  ['tour.css', 'landing/tour.css'],
  ['tour.mjs', 'landing/tour.mjs'],
  ['product-sections.css', 'landing/product-sections.css'],
  ['sample-editor-cta.css', 'landing/sample-editor-cta.css'],
  ['bagged-mark.svg', 'landing/bagged-mark.svg'],
  ['wordpress-reference.css', 'landing/wordpress-reference.css'],
  ['wordpress-mark.svg', 'landing/wordpress-mark.svg'],
  ['favicon.png', 'wp-content/themes/food-site/assets/favicon.png'],
  ['inter.woff2', 'landing/inter.woff2'],
  ['inter-OFL.txt', 'landing/inter-OFL.txt'],
  ['fraunces.woff2', 'landing/fraunces.woff2'],
  ['fraunces-OFL.txt', 'landing/fraunces-OFL.txt'],
  ['country-sourdough.jpg', 'fixtures/media/country-sourdough.jpg'],
  ['pear-and-almond.jpg', 'fixtures/media/pear-and-almond.jpg'],
  ['rosemary-focaccia.jpg', 'fixtures/media/rosemary-focaccia.jpg'],
  ['workspace-preview.jpg', 'docs/assets/bagged-editor.jpg'],
];

export function archiveInputs(bakery, seasons = {}) {
  const keys = [...Object.keys(bakery.media), ...Object.keys(seasons).map(key => 'seasonal-' + key)];
  const media = keys.map(key => {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error('Invalid fixture media key.');
    return [
      [`bagged-fixtures/media/${key}.jpg`, `fixtures/media/${key}.jpg`],
      [`bagged-fixtures/media/preview/${key}.jpg`, `fixtures/media/preview/${key}.jpg`],
    ];
  }).flat();
  const theme = [
    'style.css', 'functions.php', 'design.php', 'restaurant-starter.php', 'campaigns.php', 'bakery-campaigns.php', 'index.php', 'page.php', 'header.php', 'footer.php',
    'archive-food_special.php', 'single-food_special.php', '404.php', 'assets/bakery.css', 'assets/scrollbars.css',
    'parts/site-brand.php', 'assets/design.css', 'assets/customize-loading.css', 'assets/customize-loading.js',
    'assets/menu.css', 'assets/menu.js', 'assets/motion.css', 'assets/motion.js', 'assets/section-scroll.js',
    'patterns/home.php', 'patterns/catering.php', 'patterns/events.php',
    'patterns/menu.php', 'patterns/about.php', 'patterns/visit.php',
    'patterns/section-menu-category.php', 'patterns/section-photo-story.php',
    'patterns/section-visit-details.php', 'patterns/section-call-to-action.php',
    'assets/restaurant-starter.css', 'assets/campaigns.css', 'assets/favicon.png', 'assets/reference-photo-placeholder.png',
    'inspect-preview.php', 'inspect-admin.php', 'assets/inspect-preview.js', 'assets/inspect-preview.css',
    'assets/inspect-admin.js', 'assets/inspect-admin.css', 'assets/elementor-customer-preview.js', 'assets/workspace-dialogs.js',
    'editor-tours.php', 'assets/editor-tours.js', 'assets/editor-tours.css',
    'settings-autosave.php', 'assets/settings-autosave.js', 'portfolio-preview.php', 'assets/portfolio-preview.js',
    'assets/fonts/fraunces.woff2', 'assets/fonts/fraunces-OFL.txt',
    'assets/fonts/dm-sans.woff2', 'assets/fonts/dm-sans-OFL.txt',
  ].map(file => [`food-site/${file}`, `wp-content/themes/food-site/${file}`]);
  return [
    ['food-site.zip', [
      ...theme,
      ['food-site/assets/portfolio-rasterizer.js', 'node_modules/html2canvas/dist/html2canvas.min.js'],
      ['food-site/assets/portfolio-rasterizer-LICENSE.txt', 'node_modules/html2canvas/LICENSE'],
    ]],
    ['food-site-core.zip', [
      ['food-site-core/food-site-core.php', 'wp-content/plugins/food-site-core/food-site-core.php'],
    ]],
    ['bakery-fixtures.zip', [
      ['bagged-fixtures/site.json', 'fixtures/site.json'],
      ['bagged-fixtures/bakery.json', 'fixtures/bakery.json'],
      ['bagged-fixtures/bakery-seasons.json', 'fixtures/bakery-seasons.json'],
      ['bagged-design/tokens.json', 'design/tokens.json'],
      ['bagged-layouts/bakery.php', 'elementor/bakery.php'],
      ['bagged-layouts/seed-site.php', 'tools/seed-site.php'],
      ['bagged-layouts/seed-scratch.php', 'tools/seed-scratch.php'],
      ['bagged-layouts/workspace.php', 'tools/workspace.php'],
      ['bagged-layouts/workspace-restore-config.php', 'tools/workspace-restore-config.php'],
      ['bagged-layouts/workspace-undo.php', 'tools/workspace-undo.php'],
      ['bagged-layouts/workspace-assistant.php', 'tools/workspace-assistant.php'],
      ['bagged-layouts/workspace-assistant-media.php', 'tools/workspace-assistant-media.php'],
      ['bagged-layouts/workspace-assistant-settings.php', 'tools/workspace-assistant-settings.php'],
      ['bagged-layouts/workspace-assistant-elementor.php', 'tools/workspace-assistant-elementor.php'],
      ['bagged-layouts/workspace-handoff.php', 'tools/workspace-handoff.php'],
      ['bagged-layouts/workspace-project-export.php', 'tools/workspace-project-export.php'],
      ['bagged-layouts/workspace-project-restore.php', 'tools/workspace-project-restore.php'],
      ['bagged-layouts/workspace-assistant-blocks.php', 'tools/workspace-assistant-blocks.php'],
      ['bagged-layouts/workspace-migration.php', 'tools/workspace-migration.php'],
      ['bagged-layouts/workspace-reference-import.php', 'tools/workspace-reference-import.php'],
      ['bagged-layouts/workspace-portfolio.php', 'tools/workspace-portfolio.php'],
      ...media,
    ]],
  ];
}

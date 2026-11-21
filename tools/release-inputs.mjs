export const guideFiles = ['index.html', 'guide.css', 'guide.mjs'];

export function archiveInputs(bakery) {
  const media = Object.keys(bakery.media).map(key => {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error('Invalid fixture media key.');
    return [`bagged-fixtures/media/${key}.jpg`, `fixtures/media/${key}.jpg`];
  });
  const theme = [
    'style.css', 'functions.php', 'index.php', 'page.php', 'header.php', 'footer.php',
    'archive-food_special.php', 'single-food_special.php', '404.php', 'assets/bakery.css',
  ].map(file => [`food-site/${file}`, `wp-content/themes/food-site/${file}`]);
  return [
    ['food-site.zip', theme],
    ['food-site-core.zip', [
      ['food-site-core/food-site-core.php', 'wp-content/plugins/food-site-core/food-site-core.php'],
    ]],
    ['bakery-fixtures.zip', [
      ['bagged-fixtures/site.json', 'fixtures/site.json'],
      ['bagged-fixtures/bakery.json', 'fixtures/bakery.json'],
      ['bagged-design/tokens.json', 'design/tokens.json'],
      ['bagged-layouts/bakery.php', 'elementor/bakery.php'],
      ['bagged-layouts/seed-site.php', 'tools/seed-site.php'],
      ...media,
    ]],
  ];
}

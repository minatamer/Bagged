import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const inspect = readFileSync(new URL('../wp-content/themes/food-site/assets/inspect-admin.js', import.meta.url), 'utf8');
const general = { 'date-format': '#date_format_custom', 'time-format': '#time_format_custom',
  'week-start': '#start_of_week', timezone: '#timezone_string' };
const reading = { homepage: '#page_on_front:not(:disabled)', 'posts-per-page': '#posts_per_page',
  'feed-items': '#posts_per_rss', 'feed-content': 'input[name="rss_use_excerpt"]:checked' };
const media = { 'thumbnail-width': '#thumbnail_size_w', 'thumbnail-height': '#thumbnail_size_h', 'thumbnail-crop': '#thumbnail_crop',
  'medium-width': '#medium_size_w', 'medium-height': '#medium_size_h', 'large-width': '#large_size_w', 'large-height': '#large_size_h',
  'upload-folders': '#uploads_use_yearmonth_folders' };

test('assistant settings guides highlight and focus the real control for each setting', () => {
  for (const [screen, fields] of Object.entries({ 'options-general.php': general, 'options-reading.php': reading, 'options-media.php': media })) {
    for (const [field, expected] of Object.entries(fields)) {
      const events = [];
      const document = {
        readyState: 'complete', getElementById: () => null, querySelector: () => null, addEventListener() {},
        querySelectorAll(selector) {
          return selector === expected ? [{ ownerDocument: this, getClientRects: () => [{}], matches: () => true,
            setAttribute: attribute => events.push(attribute), scrollIntoView() {}, focus: () => events.push(expected) }] : [];
        },
      };
      const window = { location: { pathname: '/wp-admin/' + screen, search: '?bagged_focus=' + field }, setTimeout() {} };
      runInNewContext(inspect, { window, document, URLSearchParams, AbortController });
      assert.deepEqual(events, ['data-bagged-focus-highlight', expected]);
    }
  }
});

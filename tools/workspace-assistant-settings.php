<?php

defined('ABSPATH') || exit;

function bagged_assistant_display_format(string $value, bool $time): bool {
    if (strlen($value) > 64 || preg_match('/[&<>\x00-\x1f\x7f]/', $value) || str_ends_with($value, '\\')) return false;
    $tokens = preg_replace('~\\\\.~s', '', $value);
    return preg_match($time ? '/[gGhHisuvcrU]/' : '/[dDjlNSwzWFmMntLoXxYycrU]/', $tokens) === 1;
}

function bagged_assistant_native_timezone(string $value): bool {
    if ($value === 'UTC' || in_array($value, timezone_identifiers_list(), true)) return true;
    if (!preg_match('/^UTC[+-](?:0|[1-9][0-9]?)(?:\.[0-9]{1,2})?$/D', $value)) return false;
    $picker = new WP_HTML_Tag_Processor(wp_timezone_choice('UTC'));
    while ($picker->next_tag('option')) {
        if ($picker->get_attribute('value') === $value) return true;
    }
    return false;
}

function bagged_assistant_set_timezone(string $value): bool {
    if (!preg_match('/^UTC[+-]/', $value)) {
        update_option('timezone_string', $value);
        return get_option('timezone_string') === $value;
    }
    $previous = get_option('timezone_string');
    update_option('timezone_string', '');
    if (get_option('timezone_string') !== '') return false;

    $offset = (string) (float) substr($value, 3);
    update_option('gmt_offset', $offset);
    if ((float) get_option('gmt_offset') === (float) $offset) return true;
    update_option('timezone_string', $previous);
    return false;
}

function bagged_assistant_add_settings(Bagged_Assistant_Fields $catalog): void {
    if (!current_user_can('manage_options')) return;

    $general = 'WordPress · General Settings';
    $general_screen = '/wp-admin/options-general.php?bagged_focus=';
    $reading = 'WordPress · Reading Settings';
    $reading_screen = '/wp-admin/options-reading.php?bagged_focus=';
    $media = 'WordPress · Media Settings';
    $media_screen = '/wp-admin/options-media.php?bagged_focus=';
    $write_option = static function (string $option, string $value): bool {
        if (!current_user_can('manage_options')) return false;
        update_option($option, $value);
        return (string) get_option($option) === $value;
    };

    foreach (['date' => 'Date format (WordPress pattern, e.g. Y-m-d or F j, Y)',
        'time' => 'Time format (WordPress pattern, e.g. H:i or g:i a)'] as $kind => $label) {
        $id = $kind . '-format';
        $option = $kind . '_format';
        $catalog->add('settings.' . $id, $label, 'text', (string) get_option($option), null, $general,
            $general_screen . $id, static fn (string $value): bool => $write_option($option, $value),
            static fn (string $value): bool => bagged_assistant_display_format($value, $kind === 'time'));
    }

    $days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    $day_values = array_flip(array_map('strtolower', $days));
    $weekday = static fn (string $value): ?int => preg_match('/^[0-6]$/D', $value) ? (int) $value
        : ($day_values[strtolower($value)] ?? null);
    $catalog->add('settings.week-start', 'Week starts on (use a weekday name)', 'text',
        $days[(int) get_option('start_of_week')] ?? 'Unset', null, $general, $general_screen . 'week-start',
        static fn (string $value): bool => $write_option('start_of_week', (string) $weekday($value)),
        static fn (string $value): bool => $weekday($value) !== null);

    $offset = (float) get_option('gmt_offset');
    $timezone = get_option('timezone_string') ?: 'UTC' . ($offset >= 0 ? '+' : '') . $offset;
    $catalog->add('settings.timezone', 'Timezone (native region/city, UTC or displayed offset, e.g. UTC+5.75)', 'text',
        $timezone, null, $general, $general_screen . 'timezone',
        static fn (string $value): bool => current_user_can('manage_options') && bagged_assistant_set_timezone($value),
        'bagged_assistant_native_timezone');

    foreach ([
        'posts-per-page' => ['posts_per_page', 'Number of recent posts on archive pages'],
        'feed-items' => ['posts_per_rss', 'Number of recent items in RSS feeds'],
    ] as $id => [$option, $label]) {
        $catalog->add('settings.' . $id, $label . ' (positive whole number)', 'text', (string) get_option($option),
            null, $reading, $reading_screen . $id,
            static fn (string $value): bool => $write_option($option, (string) (int) $value),
            static fn (string $value): bool => filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) !== false);
    }
    $feed_content = ['full text' => '0', 'excerpt' => '1'];
    $catalog->add('settings.feed-content', 'RSS feed content for each post (Full text or Excerpt)', 'text',
        get_option('rss_use_excerpt') ? 'Excerpt' : 'Full text', null, $reading, $reading_screen . 'feed-content',
        static fn (string $value): bool => $write_option('rss_use_excerpt', $feed_content[strtolower($value)]),
        static fn (string $value): bool => isset($feed_content[strtolower($value)]));

    foreach (['thumbnail' => 'Thumbnail', 'medium' => 'Medium image', 'large' => 'Large image'] as $size => $label) {
        foreach (['width' => 'w', 'height' => 'h'] as $dimension => $suffix) {
            $id = "$size-$dimension";
            $option = "{$size}_size_$suffix";
            $catalog->add('settings.' . $id, "$label $dimension (0 to 8192 pixels)", 'text', (string) get_option($option),
                null, $media, $media_screen . $id,
                static fn (string $value): bool => $write_option($option, $value),
                static fn (string $value): bool => preg_match('/^(?:0|[1-9][0-9]{0,3})$/D', $value) === 1 && (int) $value <= 8192);
        }
    }
    $switch = ['on' => '1', 'off' => '0', 'yes' => '1', 'no' => '0', '1' => '1', '0' => '0'];
    $catalog->add('settings.thumbnail-crop', 'Crop thumbnail to exact dimensions (on or off)', 'text',
        get_option('thumbnail_crop') ? 'On' : 'Off', null, $media, $media_screen . 'thumbnail-crop',
        static fn (string $value): bool => $write_option('thumbnail_crop', $switch[strtolower($value)]),
        static fn (string $value): bool => isset($switch[strtolower($value)]));
    $catalog->add('settings.upload-folders', 'Organize new media uploads into month- and year-based folders (on or off)', 'text',
        get_option('uploads_use_yearmonth_folders') ? 'On' : 'Off', null, $media, $media_screen . 'upload-folders',
        static fn (string $value): bool => $write_option('uploads_use_yearmonth_folders', $switch[strtolower($value)]),
        static fn (string $value): bool => isset($switch[strtolower($value)]));
}

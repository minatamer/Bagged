import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../wp-content/themes/food-site/assets/inspect-admin.js', import.meta.url), 'utf8');
const source = script.slice(script.indexOf('  function keyboardAccessibleAction('), script.indexOf('  function elementorFocus('));

function focusFixture(setting, metadata, activeTab = 'content', option) {
  const calls = [];
  const view = { activeTab, activeSection: '', getControlModel: name => {
    const base = setting.replace(/_(?:tablet|mobile)$/, '');
    return name === base ? new Map(Object.entries(metadata)) : undefined;
  } };
  const panel = new Map();
  let device = 'desktop';
  const application = {
    channels: { deviceMode: { request: name => name === 'currentMode' ? device : undefined } },
    changeDeviceMode: next => calls.push(['device', next]),
  };
  function find(root, ...selectors) {
    return selectors.map(selector => root.get(selector)).find(Boolean);
  }
  function mark(control, field) {
    calls.push(['focus', control, field]);
    return true;
  }
  const createFocus = runInNewContext(source + '\nelementorStyleFocus;', { find, mark, CSS: { escape: String } });
  const focus = createFocus(setting, option);
  return { panel, view, calls, focus: () => focus(application, view, panel), device: next => { device = next; } };
}

test('Elementor waits for the exact device, Style tab, and responsive control before focusing', () => {
  for (const device of ['tablet', 'mobile']) {
    const setting = `width_${device}`;
    const { panel, view, calls, focus, device: changeDevice } = focusFixture(setting, { tab: 'style', section: 'section_style_image' });
    const desktopControl = new Map();
    panel.set('.elementor-control-width', desktopControl);
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    assert.deepEqual(calls, [['device', device]]);

    changeDevice(device);
    assert.equal(focus(), false);
    panel.set('.elementor-panel-navigation-tab[data-tab="style"]', { click: () => calls.push(['tab', 'style']) });
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    view.activeTab = 'style';
    assert.equal(focus(), false);
    panel.set('.elementor-control-section_style_image .elementor-panel-heading', { click: () => calls.push(['section', 'section_style_image']) });
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    view.activeSection = 'section_style_image';
    assert.equal(focus(), false);

    const size = {};
    const control = new Map([['.elementor-slider-input input:not(:disabled)', size]]);
    panel.set(`.elementor-control-${setting}`, control);
    assert.equal(focus(), true);
    assert.deepEqual(calls, [['device', device], ['tab', 'style'], ['section', 'section_style_image'], ['focus', control, size]]);
  }
});

test('Elementor opens the native Normal color tab without changing device or activating the color input', () => {
  const { panel, view, calls, focus, device } = focusFixture('title_color', {
    tab: 'style', section: 'section_title_style', inner_tab: 'title_colors_normal',
  }, 'style');
  view.activeSection = 'section_title_style';
  device('tablet');
  panel.set('.elementor-control-title_colors_normal:not(.e-tab-active) .elementor-panel-tab-heading', {
    click: () => calls.push(['inner', 'normal']),
  });
  assert.equal(focus(), false);
  assert.equal(focus(), false);
  const picker = { click: () => assert.fail('Guidance must never open or change the color picker') };
  const control = new Map([['button.pcr-button, button.wp-color-result', picker]]);
  panel.set('.elementor-control-title_color', control);
  assert.equal(focus(), true);
  assert.deepEqual(calls, [['inner', 'normal'], ['focus', control, picker]]);
});

test('Elementor focuses native Image crop and Normal opacity controls', () => {
  const section = 'section_style_image';
  const slider = '.elementor-slider-input input:not(:disabled)';
  for (const [setting, device, selector] of [
    ['space_tablet', 'tablet', slider], ['height_mobile', 'mobile', slider],
    ['object-fit_tablet', 'tablet', '[data-setting="object-fit_tablet"]:not([type="hidden"]):not(:disabled)'],
    ['object-position_mobile', 'mobile', '[data-setting="object-position_mobile"]:not([type="hidden"]):not(:disabled)'],
  ]) {
    const fixture = focusFixture(setting, { tab: 'style', section }, 'style');
    fixture.view.activeSection = section;
    assert.equal(fixture.focus(), false);
    fixture.device(device);
    assert.equal(fixture.focus(), false, 'Wait for the native prerequisite before focusing');
    const field = { click: () => assert.fail('Guidance must leave Image presentation unchanged') };
    const control = new Map([[selector, field]]);
    fixture.panel.set(`.elementor-control-${setting}`, control);
    assert.equal(fixture.focus(), true);
    assert.deepEqual(fixture.calls, [['device', device], ['focus', control, field]]);
  }

  const fixture = focusFixture('opacity', { tab: 'style', section, inner_tab: 'normal' }, 'style');
  fixture.view.activeSection = section;
  fixture.device('tablet');
  fixture.panel.set('.elementor-control-normal:not(.e-tab-active) .elementor-panel-tab-heading', { click: () => fixture.calls.push(['normal']) });
  assert.equal(fixture.focus(), false);
  const field = { click: () => assert.fail('Guidance must leave opacity unchanged') };
  const normal = new Map([[slider, field]]);
  fixture.panel.set('.elementor-control-opacity', normal);
  assert.equal(fixture.focus(), true);
  assert.deepEqual(fixture.calls, [['normal'], ['focus', normal, field]]);
  assert.equal(focusFixture('opacity_hover', { tab: 'style', section }, 'style').focus(), false);
});

test('Elementor guides to the native Advanced spacing row for widgets and containers', () => {
  const topSelector = '.elementor-control-dimension input[data-setting="top"]:not(:disabled)';
  for (const [key, device, section] of [['_padding', 'mobile', '_section_style'], ['margin', 'tablet', 'section_layout']]) {
    const setting = `${key}_${device}`;
    const fixture = focusFixture(setting, { tab: 'advanced', section });
    const { panel, view, calls, focus } = fixture;
    panel.set(`.elementor-control-${key}`, new Map([[topSelector, {}]]));
    assert.equal(focus(), false);
    assert.deepEqual(calls, [['device', device]]);
    fixture.device(device);

    panel.set('.elementor-panel-navigation-tab[data-tab="advanced"]', { click: () => calls.push(['tab', 'advanced']) });
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    view.activeTab = 'advanced';
    panel.set(`.elementor-control-${section} .elementor-panel-heading`, { click: () => calls.push(['section', section]) });
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    view.activeSection = section;
    assert.equal(focus(), false);

    const top = { click: () => assert.fail('Guidance must not change the native spacing values') };
    const control = new Map([[topSelector, top]]);
    panel.set(`.elementor-control-${setting}`, control);
    assert.equal(focus(), true);
    assert.deepEqual(calls, [['device', device], ['tab', 'advanced'], ['section', section], ['focus', control, top]]);
  }

  for (const key of ['_padding_widescreen', '__margin']) {
    const fixture = focusFixture(key, { tab: 'advanced' });
    assert.equal(fixture.focus(), false);
    assert.deepEqual(fixture.calls, []);
  }
});

test('Elementor follows the registered panel and rejects unsupported style keys', () => {
  const heading = focusFixture('header_size', { tab: 'content' }, 'style');
  const select = {};
  const control = new Map([['[data-setting="header_size"]:not([type="hidden"]):not(:disabled)', select]]);
  heading.panel.set('.elementor-control-header_size', control);
  assert.equal(heading.focus(), false);
  heading.panel.set('.elementor-panel-navigation-tab[data-tab="content"]', { click: () => { heading.view.activeTab = 'content'; } });
  assert.equal(heading.focus(), false);
  assert.equal(heading.focus(), true);
  assert.deepEqual(heading.calls, [['focus', control, select]]);

  for (const [setting, device] of [['flex_direction', 'desktop'], ['flex_justify_content_tablet', 'tablet'], ['flex_align_items_mobile', 'mobile']]) {
    const layout = focusFixture(setting, { tab: 'content', section: 'section_layout_container' });
    layout.view.activeSection = 'section_layout_container';
    layout.device(device);
    const group = new Map();
    layout.panel.set(`.elementor-control-${setting}`, group);
    assert.equal(layout.focus(), true);
    assert.deepEqual(layout.calls, [['focus', group, group]]);
  }

  const unsupported = focusFixture('title_color_mobile', { tab: 'style' }, 'style');
  assert.equal(unsupported.focus(), false);
  assert.deepEqual(unsupported.calls, []);
});

test('Elementor focuses the exact device slider or select in the local Typography popover', () => {
  const slider = '.elementor-slider-input input[data-setting="size"]:not(:disabled)';
  for (const [setting, device, section, selector] of [
    ['typography_font_size', 'desktop', 'section_title_style', slider],
    ['typography_line_height_tablet', 'tablet', 'section_style', slider],
    ['typography_letter_spacing_mobile', 'mobile', 'section_title_style', slider],
    ['typography_word_spacing_tablet', 'tablet', 'section_style', slider],
    ['typography_font_family', 'tablet', 'section_style', '.select2-selection[tabindex]'],
    ['typography_font_weight', 'tablet', 'section_style', 'select[data-setting="typography_font_weight"]:not(:disabled)'],
    ['typography_font_style', 'desktop', 'section_style', 'select[data-setting="typography_font_style"]:not(:disabled)'],
    ['typography_text_transform', 'desktop', 'section_style', 'select[data-setting="typography_text_transform"]:not(:disabled)'],
    ['typography_text_decoration', 'desktop', 'section_style', 'select[data-setting="typography_text_decoration"]:not(:disabled)'],
  ]) {
    const fixture = focusFixture(setting, { tab: 'style', section });
    const { panel, view, calls, focus } = fixture;
    if (/_tablet$|_mobile$/.test(setting)) {
      assert.equal(focus(), false);
      assert.deepEqual(calls.splice(0), [['device', device]]);
    }
    fixture.device(device);
    panel.set('.elementor-panel-navigation-tab[data-tab="style"]', { click() { calls.push(['tab']); view.activeTab = 'style'; } });
    panel.set(`.elementor-control-${section} .elementor-panel-heading`, { click() { calls.push(['section', section]); view.activeSection = section; } });
    const getControl = view.getControlModel;
    const starter = new Map([['name', 'typography_typography']]);
    view.getControlModel = name => name === 'typography_typography' ? starter : getControl(name);
    view.getControlViewByModel = model => {
      assert.equal(model, starter);
      return { getControlValue: () => 'custom', getGlobalKey: () => undefined, reRoute: active => calls.push(['popover', active]) };
    };
    for (let attempt = 0; attempt < 4; attempt++) assert.equal(focus(), false);
    assert.deepEqual(calls, [['tab'], ['section', section], ['popover', true]]);
    const control = new Map();
    panel.set(`.elementor-control-${setting}`, control);
    assert.equal(focus(), false, 'Wait for the exact input after the group opens');
    const field = { click: () => assert.fail('The guide must leave typography values unchanged') };
    control.set(selector, field);
    assert.equal(focus(), true);
    assert.deepEqual(calls, [['tab'], ['section', section], ['popover', true], ['focus', control, field]]);
  }
});

test('Elementor Typography focuses the keyboard-accessible native pencil for inherited styles', () => {
  for (const [mode, global] of [['', undefined], ['custom', 'globals/typography?id=primary']]) {
    const { panel, view, calls, focus } = focusFixture('typography_font_size', { tab: 'style' }, 'style');
    const getControl = view.getControlModel;
    view.getControlModel = name => name === 'typography_typography' ? new Map() : getControl(name);
    view.getControlViewByModel = () => ({ getControlValue: () => mode, getGlobalKey: () => global,
      reRoute: () => assert.fail('Inherited typography requires an intentional owner action') });
    const pencil = { matches: () => false, setAttribute: (name, value) => calls.push([name, value]),
      addEventListener: () => {}, click: () => assert.fail('Focusing the pencil must not detach the inherited font') };
    const group = new Map([['.elementor-control-popover-toggle-toggle-label', pencil]]);
    panel.set('.elementor-control-typography_typography', group);
    assert.equal(focus(), true);
    assert.equal(pencil.tabIndex, 0);
    assert.deepEqual(calls, [['role', 'button'], ['focus', group, pencil]]);
  }
  for (const setting of ['typography_font_weight_tablet', 'typography_font_family_tablet', 'typography_font_size_widescreen']) {
    const unsupported = focusFixture(setting, { tab: 'style' }, 'style');
    assert.equal(unsupported.focus(), false);
    assert.deepEqual(unsupported.calls, []);
  }
});

test('Elementor opens native Link Options and focuses the exact checkbox without toggling it', () => {
  for (const option of ['is_external', 'nofollow']) {
    const { panel, calls, focus } = focusFixture('link', { tab: 'content' }, 'content', option);
    const disclosure = { click: () => calls.push(['disclosure']) };
    const control = new Map([['.elementor-control-url-more', disclosure]]);
    panel.set('.elementor-control-link', control);
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    assert.deepEqual(calls, [['disclosure']]);

    const field = { click: () => assert.fail('Guidance must leave the link option unchanged') };
    control.set(`input[data-setting="${option}"]:not(:disabled)`, field);
    assert.equal(focus(), true);
    assert.deepEqual(calls, [['disclosure'], ['focus', control, field]]);
  }

  const unsupported = focusFixture('link', { tab: 'content' }, 'content', 'custom_attributes');
  assert.equal(unsupported.focus(), false);
  assert.deepEqual(unsupported.calls, []);
});

test('Elementor follows the Image content section and focuses the requested caption control', () => {
  for (const setting of ['caption_source', 'caption']) {
    const { panel, view, calls, focus, device } = focusFixture(setting, { tab: 'content', section: 'section_image' }, 'style');
    device('tablet');
    panel.set('.elementor-panel-navigation-tab[data-tab="content"]', { click: () => {
      calls.push(['tab', 'content']);
      view.activeTab = 'content';
    } });
    panel.set('.elementor-control-section_image .elementor-panel-heading', { click: () => {
      calls.push(['section', 'section_image']);
      view.activeSection = 'section_image';
    } });
    assert.equal(focus(), false);
    assert.equal(focus(), false);
    assert.equal(focus(), false);

    const field = { click: () => assert.fail('Guidance must leave caption settings unchanged') };
    const control = new Map([[`[data-setting="${setting}"]:not([type="hidden"]):not(:disabled)`, field]]);
    panel.set(`.elementor-control-${setting}`, control);
    assert.equal(focus(), true);
    assert.deepEqual(calls, [['tab', 'content'], ['section', 'section_image'], ['focus', control, field]]);
  }
});

test('a trusted pointer action stops a pending Elementor guide without consuming the user’s input', () => {
  const start = script.slice(script.indexOf('  function start()'), script.indexOf('  if (document.readyState'));
  const queued = [];
  const documentEvents = new Map();
  const document = {
    getElementById: () => null,
    addEventListener: (type, listener) => documentEvents.set(type, listener),
  };
  let attempts = 0;
  runInNewContext(start + '\nstart();', {
    screen: 'post.php', isElementor: true, isPostEditor: true, newPage: false, AbortController, document,
    editorCanvas: () => document, frameDocument: () => null,
    window: { setTimeout: callback => queued.push(callback) },
    elementorFocus: () => () => { attempts++; return false; },
  });
  assert.equal(attempts, 1);
  documentEvents.get('pointerdown')({ isTrusted: false });
  queued.shift()();
  assert.equal(attempts, 2);
  const preservePointer = () => assert.fail('A native pointer event must pass through unchanged');
  documentEvents.get('pointerdown')({ isTrusted: true, preventDefault: preservePointer, stopPropagation: preservePointer });
  queued.shift()();
  assert.equal(attempts, 2);
});

# Making a theme

A theme is a folder in `src/themes/<id>/`: a layout for wide cards, its CSS, and a few settings. The card does the rest
(players, media browser, meters, connecting and errors, translations, the theme menu). This guide takes you from
nothing to a pull request.

## 1. Start one

```bash
npm ci
npm run new-theme -- tubeamp "Tube Amp" --accent "#ff7a45" --tags retro,skeuomorphic
npm run build
node test/serve.mjs     # then open http://localhost:8790/test/harness.html?cfg={"theme":"tubeamp"}
```

- The **id** (`tubeamp`) is what people write in their configuration (`theme: tubeamp`): 2–24 lower-case letters and
  digits, starting with a letter. The **name** ("Tube Amp") is what the theme menu and the editor show.
- Pick a name that isn't a product or brand name.
- `--tags` picks the theme's styles for the gallery's filters from a fixed list (`THEME_TAGS` in `src/themes/types.ts`:
  retro, minimal, light, colourful, skeuomorphic). Default: minimal.
- `new-theme` creates three files in `src/themes/tubeamp/`: `meta.ts` (menu colours, accent, tags), `index.ts` (layout
  and settings) and `styles.ts` (CSS). It adds the theme to the catalogue (`src/themes/catalogue.ts`, at the end of the
  menu) and to the `ThemeId` type, and puts its name in the six translations (`src/translations/*.json`). Translate the
  name there if it needs it.
- Your theme is **not** in the card file: `npm run build` makes it a file of its own next to the card,
  `dist/hifi-theme-tubeamp.<hash>.js`, which the card loads the first time someone picks the theme. So a card with
  hundreds of themes stays as small as one with eight. Only the eight built-in themes are in the card file
  (`src/themes/registry.ts`); don't add yours there.
- The new theme is plain on purpose, but it is complete: every control the theme contract checks is there and named
  for screen readers, in dark and light. Change how it looks; keep what it does.

`test/harness.html` is the card with a mock Home Assistant (players, a playing track, the media browser). Add `&w=720`
or `&w=400` to see the tablet and phone widths, and `"mode":"light"` to the configuration for light mode.

## 2. The layout (`index.ts`) and the catalogue entry (`meta.ts`)

```ts
// meta.ts: what the menu, the editor and the gallery show, without the theme's code
export const meta: ThemeMeta = { id: 'tubeamp', swatch: […], accent: '#ff7a45', tags: ['retro', 'skeuomorphic'] };
// index.ts: the theme's code
export function tubeampWide(vm: VM): TemplateResult { … }   // the wide layout
export const tubeampTheme: ThemeDef = { id: 'tubeamp', meterBars: 72, outputStyle: 's', wide: tubeampWide, styles };
```

`meta.ts` must stay small and must not import the theme's code: the menu and the gallery load it for every theme, and
only the theme you pick loads its code.

**What a theme may import:** `lit`, `src/ui.ts` (`'../../ui'`), the parts (`'../parts'`), types (`'../types'`), and
files in its own folder. Nothing else: a theme file gets Lit, ui.ts and the parts from the card when it is loaded, so
it carries no copy of them, and the build stops with an error if a theme imports anything else.

**The stage.** The wide layout draws on a 1200 × 460 stage that the card scales to its width. `pos(x, y, w, h)` (from
`src/ui.ts`) gives the CSS to place an element on it. A taller stage: `stageH` in the settings.

**What to draw from.** `vm` (the `VM` type in `src/themes/types.ts`) holds the state of the selected player and the
actions its controls call: `vm.title`, `vm.artist`, `vm.album`, `vm.art`, `vm.status`, `vm.caps` (what the player can
do), `vm.show('seek')` (parts the user switched off), `vm.key('next')`, `vm.pick(i)`, `vm.t('volume')` (translations) and
more. Draw a control only when the player supports it (`vm.caps.stop`, `vm.caps.mute`, …).

**Building blocks** (`src/themes/parts/`), so a theme doesn't re-make what every theme needs:

| Part | Draws |
| --- | --- |
| `transport(vm)` | The transport keys the player supports, in order, with symbol, name and size. You draw them. `pressed(vm, k)` gives Shuffle and Repeat their on/off state. |
| `favBtn(vm, cls, style)` | The ♥ key, when the player has Music Assistant's favourite button. |
| `themeToggle(vm)` | The theme button and menu. |
| `statusHTML(vm)` | PLAYING / PAUSED / CONNECTING… and the output's name. |
| `phaseBox(vm, style)` | The connecting / failed box, with Try again and Play on another speaker. |
| `outputSelect(vm, 's' or 'c', style)`, `spkBtn(…)` | The output picker and the Speakers key. |
| `artBox(vm)` | The cover, or a placeholder when there is none. |
| `knob(…)`, `vu(…)` (`src/ui.ts`) | A volume knob, a needle VU meter. |

**What the card fills in for you.** Elements with these attributes are updated many times a second without
re-drawing the layout: `data-k="el"` (time played), `"rm"` (time left), `"vv"` (volume), `"pfill"` / `"pdot"` (the
position bar, with `data-w` its width), `"rcap"` (radio mode line); canvases `data-cv="spc"` (spectrum) and
`data-cv="mtr"` (level meters). Copy them from the template or from another theme.

**Catalogue entry** (`ThemeMeta` in `src/themes/types.ts`, in `meta.ts`):

| Setting | Meaning |
| --- | --- |
| `swatch` | The three colours the theme menu shows. |
| `accent` | The default accent colour; the `accent` option overrides it. In CSS: `var(--acc)`, and `var(--acc-ink)` for text on it. |
| `tags` | Styles for the gallery's filters, from `THEME_TAGS`. |
| `aliases` | Old ids still accepted in configurations, if the theme was ever renamed. |

**Settings** (`ThemeDef` in `src/themes/types.ts`, in `index.ts`):

| Setting | Meaning |
| --- | --- |
| `meterBars` | Level bands the browser player measures for the wide layout's meters. |
| `outputStyle` | `'s'` or `'c'`: the output picker's look in the phone dialog. |
| `stageH` | Height of the wide stage (default 460). |
| `needles` | The meter loop turns VU needles (`data-ndl`). |
| `radioClock`, `radioColours` | Radio mode: a clock instead of the elapsed time; colours of the stream-rate and buffer bars. |
| `frame(ctx)`, `tick(ctx)` | Per-frame drawing: things that follow the position (tape counters) or move on their own (reels). See the Reel Deck. |
| `libStyles` | CSS for the media browser drawer in this theme, if it needs its own. |

**Elements the card fills in** (besides the template's `data-k` fields):

| Attribute | What the card does |
| --- | --- |
| `data-vk` | Volume: drag, wheel and arrow keys. Empty: a knob (`.ki` inside is turned); `"h"`: a horizontal bar of `data-vseg` segments; `"v"`: a vertical slider that moves as far as the pointer, with the level (0 to 1) in `--vf`. |
| `data-lvl="L"`, `"R"` | A level bar of 26 segments: the card clips the lit layer from the top. For live radio: signal and bit rate. |

In light mode the card also has the class `ha-light` when Home Assistant's own theme is light: only then use its text and
background colours. See the Cassette Deck.

## 3. The CSS (`styles.ts`)

- **Scope every rule** to the theme, or it changes other themes: `.tubeamp …` for the wide layout (the stage has the
  theme id as a class), `[data-theme=tubeamp] …` for the tablet and phone layouts, `.light .tubeamp …` for light mode.
  Prefix your class names with the id (`tubeamp-title`), as the template does.
- **Tablet and phone layouts** are shared by all themes and start from Streamer's look. Restyle them with
  `[data-theme=tubeamp]` rules; their structure (`.cp`, `.mn` and their parts) is in `src/themes.ts`.
- **Light mode**: every theme has one. Dark text on light backgrounds needs 4.5:1 contrast, and so does light text on
  dark; the contract checks the title and artist.
- **Reduced motion**: anything that keeps moving stops under `@media (prefers-reduced-motion:reduce)`; the contract
  checks it.
- **Rule order matters**: the card loads the shared CSS, then each theme's, then a few shared rules that must win
  (`cardLate` in `src/styles.ts`). Two rules of the same specificity are decided by that order.

## 4. Check it

```bash
npm run typecheck
npm test                                   # unit tests and browser tests, the theme contract included
npx playwright test contract -g tubeamp    # just your theme's contract
npm run gallery                            # pictures of every theme, state and width: open gallery/index.html
```

**The theme contract** (`test/e2e/contract.spec.ts`) runs on every theme in the catalogue when you run it, yours included, in dark and
light: named controls, transport, Stop, Shuffle/Repeat, position, volume, Mute, output picker, theme menu, ♥, now
playing, the failed box with Try again, radio, contrast, reduced motion, and hidden parts. Your theme must pass all of
it; a check it can't pass yet goes in `GAPS` at the top of that file, with the reason. On a pull request CI runs it in
full on the themes the pull request adds or changes and on the built-in ones; every other theme gets the quick check
(loads with no error, named buttons, readable title), so the run stays short however many themes there are.

**The size budget** (`npm run size`, after `npm run build`): your theme's file (`dist/hifi-theme-<id>.<hash>.js`) may be
at most 40 KB, and the card file may grow by at most 10 KB per release (`size-budget.json`). A theme over the limit
usually carries pictures or fonts it should draw with CSS, or code the parts (`src/themes/parts/`) already have.

**The gallery** shows your theme playing, paused, on the radio and after a failed stream, at 1200, 720 and 400 px,
dark and light. Look at every picture: it is what a reviewer will look at. Pull requests attach it automatically
(the `theme-gallery` artifact of the CI run).

## 5. Pull request

- One theme per pull request, with a screenshot or two in the description.
- `dist/hifi-music-player-card.js` rebuilt (`npm run build`) and committed: CI checks it matches the source.
- A line in `CHANGELOG.md` under Unreleased, and a row in the README's Themes table.
- The contract and the gallery pass; the name is translated, or left the same in every language on purpose.

Before merging, CI must pass (type check, build, `dist` matching the source, size budget, unit tests, the full contract
on your theme with no new gaps, the quick check on every other theme), and a maintainer reviews the gallery pictures
of your theme, dark and light, at every width. Themes are released only with a version of the card, after those checks.

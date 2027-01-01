# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`bible-reference-rcl` is a published React 18 component library (JavaScript, MUI v5) for Bible reference navigation. Logic lives in a headless hook and the UI is a separate component. Demo and docs: https://bible-reference-rcl.netlify.app/

## Commands

Use yarn (`yarn.lock` is the lockfile). CI runs `yarn test` on Node 20 for every push; it does not lint.

```sh
yarn                      # install
yarn start                # Styleguidist demo/docs at http://localhost:6060
yarn test                 # all Jest tests
yarn test __tests__/ReferenceUtils.spec.js                    # one file
yarn test __tests__/ReferenceUtils.spec.js -t "isRefInBook"   # tests matching a name
yarn lint                 # ESLint on src, zero warnings allowed
yarn build:vite           # build the library into dist/ (ES + CJS)
yarn build                # build the Styleguidist site into styleguide/, NOT the library
```

- `yarn lint` already fails on `main` (8 errors, 2 warnings as of v1.4.1), so compare against that baseline.
- ESLint reports `React` as unused in `.jsx` files. Keep those imports: `.babelrc` uses the classic JSX runtime, so Jest and Styleguidist need `React` in scope.
- `prepublishOnly` deletes and rebuilds `dist/`. Both `dist/` and `styleguide/` are gitignored.

## Architecture

`src/index.js` defines the public API: `BibleReference` (default export), `useBibleReference`, and the `ReferenceUtils` namespace. Every export in `src/common/ReferenceUtils.js` is therefore public.

Consumers call `useBibleReference(props)` and pass the result to the component: `<BibleReference status={state} actions={actions} />`. The prop is `status`, not `state`.

- `useBibleReference.js` owns all state: the current book/chapter/verse, the selectable lists, and navigation.
- `BibleReference.jsx` is stateless. It lays out `NavButtons` and three `ReferenceSelector`s (book, chapter, verse).
- `ReferenceSelector.jsx` wraps MUI `Autocomplete`. It holds local text and selection state, which it syncs from props in an effect. Its `onChange` prop must return a promise of a boolean; a falsy result reverts the selection.
- `BooksOfTheBible.js` holds static data: book names, ordering, and `BOOK_CHAPTER_VERSES`.

### Data shapes

- List options are `{ key, name, label }`. Book keys are lowercase IDs (`gen`, `1jn`, `obs`); chapters and verses are strings.
- `BOOK_CHAPTER_VERSES[book][chapter]` is a verse count string (`'31'`). Consumers can supply custom data through `actions.setBookChapterVerses`, where a chapter may instead be an array of verse strings. `getVerseList` handles both forms, but `isRefInBook` assumes counts.

### Navigation flow

- User navigation goes through `onPreChange` (async; returning false rejects the move, a thrown error does not block it), then state updates, then `onChange`.
- `goToBookChapterVerse` skips `onPreChange` by default, because its fourth argument `initializing` defaults to `true`. Internal callers pass `false`. `goToBookChapterVerse_` always skips it.
- `USE_FIRST` and `USE_LAST` (±Infinity) and `USE_FRONT` are sentinel positions, resolved against the target list by `doSanityCheck` / `doSanityCheckVerse`. `onPreChange` can receive unresolved sentinels; `onChange` receives resolved values.
- Invalid references fall back to the first list entry with a console warning.
- React state is not updated synchronously, so functions that change the lists and then navigate must pass the new lists along as arguments (see `setBookChapterVerses` and `updateBookList`).

### Front matter and OBS

- `addChapterFront` (`true` means `'front'`, or pass a custom string) prepends a pseudo-verse to each chapter. Stepping verse by verse into the next chapter lands on it (`USE_FRONT`); jumping by chapter or book skips it (`USE_FIRST`). Only `doSanityCheckVerse` understands this distinction.
- `addOBS` appends Open Bible Stories as book `obs`.

## Tests and docs

- Tests live in `__tests__/` and must be named `*.spec.js`. Jest defaults to the node environment, so specs that render need the `@jest-environment jsdom` docblock.
- `BibleReference.spec.js` renders the harness in `__tests__/utils/BibleReferenceTest.js`, which exposes the latest `state` and `actions` through `stateCallback`. A new hook prop must be forwarded there before it can be tested that way.
- The `.md` files beside components are live Styleguidist examples. New components must be added to `sections` in `styleguide.config.js`.

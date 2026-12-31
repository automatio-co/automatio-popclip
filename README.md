# Automatio for PopClip

A [PopClip](https://www.popclip.app/) extension: select text on your Mac, click the Automatio icon, and an AI agent looks it up on the web and answers with its sources.

The extension is in [`source/Automatio.popclipext`](source/Automatio.popclipext), and its [readme](source/Automatio.popclipext/readme.md) says how to use it and what is sent where.

Example: select "Node.js 16.6 added Array.prototype.at()", click the icon, and the clipboard holds a short answer with the release notes it was checked against.

## Work on it

```
npm install
npm run check
cd source/Automatio.popclipext
/Applications/PopClip.app/Contents/MacOS/PopClip run _test.ts test
```

MIT licence.

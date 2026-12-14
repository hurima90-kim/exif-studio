# exif-studio

An Electron application with React and TypeScript

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
$ npm install
```

### Development

```bash
$ npm run dev
```

### Build

```bash
# For windows
$ npm run build:win

# For macOS
$ npm run build:mac

# For Linux
$ npm run build:linux
```

## Release

GitHub Actions builds unsigned installers for Windows, macOS, and Linux when a
version tag is pushed. The tag must match the version in `package.json`.

```bash
npm version patch
git push origin master --follow-tags
```

The workflow creates or updates the matching GitHub Release and uploads the
installers plus `SHA256SUMS.txt`. No signing secrets or certificates are
required.

Unsigned applications trigger operating-system security warnings. Windows may
show Microsoft Defender SmartScreen, and macOS users may need to approve the
app in System Settings > Privacy & Security before opening it.

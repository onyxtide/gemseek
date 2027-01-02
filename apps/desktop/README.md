# gemseek for Windows, Mac and Linux

An Electron window around the same local server as `gemseek web`. Agents work in `Documents/gemseek`. Choose another folder in the app, or set `GEMSEEK_WORKSPACE`.

Build on the system you are building for:

```sh
cd apps/desktop
npm ci
npm run runtime    # copy gemseek and its locked dependencies into runtime/
npm start          # run from source
npm test           # open the window and run a job against local stand-ins
npm run dist       # make the installer in dist/
```

## Linux

On Ubuntu and Debian, install the `.deb`. It adds gemseek to the applications menu:

```sh
sudo apt install ./gemseek-0.1.0-linux-amd64.deb
```

On other distributions, use the `.AppImage`. Ubuntu 24.04 and later block the browser sandbox of an AppImage, so use the `.deb` there.

The Linux app is for 64-bit Intel and AMD processors.

## Unsigned builds

Builds are not signed with a developer certificate.

- **Mac:** open the app once, then choose **Open Anyway** in System Settings, Privacy & Security.
- **Windows:** in the SmartScreen window, choose **More info**, then **Run anyway**.

To publish a release, set up signing first. electron-builder reads an Apple Developer ID and a Windows certificate from [its environment variables](https://www.electron.build/code-signing). For Mac, also replace `identity` in `electron-builder.yml` and turn on the hardened runtime and notarization.

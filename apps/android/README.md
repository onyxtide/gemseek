# gemseek for Android

A companion app for Android 10 and later. It opens the gemseek that runs on your own computer. [How to connect](../../docs/phone.md).

Download `gemseek-android.apk` from the [latest release](https://github.com/onyxtide/gemseek/releases/latest) and open it on the phone. Android asks you to allow installs from your browser.

It is Kotlin around the system web view, with no libraries beyond Kotlin's own. Build it with JDK 17 or later and the Android SDK:

```sh
cd apps/android
./gradlew assemblePreview    # app/build/outputs/apk/preview/app-preview.apk
./gradlew test lint
```

The preview build is the one in releases. It is signed with a throwaway key that differs for each release, so remove the old version before you install a new one. To publish the app in a store, make an upload key and keep it out of this repository.

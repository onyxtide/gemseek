# gemseek for Android

A companion app for Android 10 and later. It opens the gemseek that runs on your own computer. [How to connect](../../docs/phone.md).

It is Kotlin around the system web view, with no libraries beyond Kotlin's own. Build it with JDK 17 or later and the Android SDK:

```sh
cd apps/android
./gradlew assembleDebug      # app/build/outputs/apk/debug/app-debug.apk
./gradlew test lint
```

The debug build is signed with a throwaway key. To publish the app, make your own upload key and keep it out of this repository.

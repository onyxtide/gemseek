# gemseek for iPhone and iPad

A companion app. It opens the gemseek that runs on your own computer. [How to connect](../../docs/phone.md).

It is SwiftUI around the system web view, with no other dependencies. Build it on a Mac with Xcode 26 and [XcodeGen](https://github.com/yonaskolb/XcodeGen):

```sh
cd apps/ios
xcodegen
open Gemseek.xcodeproj
```

To run it on your own iPhone, choose your team under **Signing & Capabilities**. To publish it, you need a membership in the Apple Developer Program.

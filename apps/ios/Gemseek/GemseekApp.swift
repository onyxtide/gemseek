import SwiftUI
import WebKit

/// Asks for the address of the person's computer, then shows the gemseek that runs there.
///
/// The app holds no keys or code. It keeps the address and the computer's sign-in cookie.
@main
struct GemseekApp: App {
    @AppStorage("address") private var saved = ""
    @State private var address: Address?
    @State private var problem: String?

    var body: some Scene {
        WindowGroup {
            Group {
                if let address {
                    SessionView(address: address, fail: { problem = $0; self.address = nil }, forget: forget)
                } else {
                    ConnectView(typed: saved, problem: problem, connect: connect)
                }
            }
            .onAppear { if address == nil, problem == nil { address = Address(typed: saved) } }
        }
    }

    private func connect(to typed: String) {
        guard let next = Address(typed: typed) else {
            problem = "Enter an address that starts with https://. Others on the network could read your sign-in over http://."
            return
        }
        problem = nil
        saved = next.remembered.absoluteString
        address = next
    }

    private func forget() {
        saved = ""
        problem = nil
        address = nil
        WKWebsiteDataStore.default().removeData(
            ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast, completionHandler: {})
    }
}

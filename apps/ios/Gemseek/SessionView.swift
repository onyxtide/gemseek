import SwiftUI
import WebKit

/// The gemseek on the computer, under a bar that names the computer.
struct SessionView: View {
    let address: Address
    let fail: (String) -> Void
    let forget: () -> Void

    @State private var reloads = 0

    var body: some View {
        NavigationStack {
            WebPage(address: address, reloads: reloads, fail: fail)
                .ignoresSafeArea(.container, edges: .bottom)
                .navigationTitle(address.origin.replacing(/^https?:\/\//, with: ""))
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Menu {
                            Button("Reload", systemImage: "arrow.clockwise") { reloads += 1 }
                            Button("Forget this computer", systemImage: "xmark.circle", role: .destructive, action: forget)
                        } label: {
                            Label("Menu", systemImage: "ellipsis")
                        }
                    }
                }
        }
    }
}

/// A web view that stays on one computer. Links elsewhere open in the browser.
struct WebPage: UIViewRepresentable {
    let address: Address
    let reloads: Int
    let fail: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(address: address, fail: fail) }

    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.isOpaque = false
        view.backgroundColor = .systemBackground
        #if DEBUG
        view.isInspectable = true
        #endif
        view.load(URLRequest(url: address.open))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        guard context.coordinator.reloads != reloads else { return }
        context.coordinator.reloads = reloads
        view.reload()
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        private let address: Address
        private let fail: (String) -> Void
        var reloads = 0

        init(address: Address, fail: @escaping (String) -> Void) {
            self.address = address
            self.fail = fail
        }

        private func openOutside(_ url: URL) {
            if Address.origin(of: url) != nil { UIApplication.shared.open(url) }
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { return decisionHandler(.cancel) }
            if Address.origin(of: url) == address.origin { return decisionHandler(.allow) }
            // Frames hold the harness's own previews, which use addresses such as blob: and about:.
            if action.targetFrame?.isMainFrame == false, Address.origin(of: url) == nil { return decisionHandler(.allow) }
            if action.targetFrame?.isMainFrame != false { openOutside(url) }
            decisionHandler(.cancel)
        }

        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url { openOutside(url) }
            return nil
        }

        /// The page of the person's computer may use the microphone, for dictation. iOS asks the person the first time.
        func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                     initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                     decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
            let asking = URL(string: "\(origin.protocol)://\(origin.host)\(origin.port == 0 ? "" : ":\(origin.port)")")
            let ours = frame.isMainFrame && asking.flatMap(Address.origin(of:)) == address.origin
            decisionHandler(ours && type == .microphone ? .grant : .deny)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let code = (error as? URLError)?.code
            if code == .cancelled || (error as NSError).domain == "WebKitErrorDomain" { return }
            let host = address.remembered.host() ?? ""
            switch code {
            case .serverCertificateUntrusted, .serverCertificateHasBadDate, .serverCertificateHasUnknownRoot,
                 .serverCertificateNotYetValid, .secureConnectionFailed:
                fail("This device does not trust the certificate of \(host). Use a trusted certificate, for example from Tailscale Serve.")
            default:
                fail("Could not reach \(host). Check that gemseek is running on your computer and that this device is on the same private network.")
            }
        }

        /// iOS can stop the page's process in the background. Load it again instead of showing an empty page.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
    }
}

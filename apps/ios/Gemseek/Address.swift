import Foundation

/// The address of the gemseek that runs on the person's computer.
struct Address: Equatable {
    /// The page to open now. It can hold a one-time sign-in token.
    let open: URL
    /// The address to keep for next time, without the token.
    let remembered: URL

    /// Scheme, host and port. Pages elsewhere open in the browser instead of the app.
    var origin: String { Address.origin(of: remembered)! }

    /// Read what the person typed or pasted.
    ///
    /// Only encrypted addresses are accepted, because whoever reads the sign-in can run commands on the
    /// computer. `http://localhost` is the exception: it does not leave the device, and tests use it.
    /// - Returns: nil when the address cannot be used.
    init?(typed: String) {
        let text = typed.trimmingCharacters(in: .whitespacesAndNewlines)
        let hasScheme = text.range(of: "^[a-zA-Z][a-zA-Z0-9+.-]*:(?![0-9])", options: .regularExpression) != nil
        guard let parts = URLComponents(string: hasScheme ? text : "https://" + text, encodingInvalidCharacters: false),
              parts.user == nil, parts.password == nil,
              let url = parts.url, let origin = Address.origin(of: url),
              origin.hasPrefix("https://") || parts.host?.lowercased() == "localhost"
        else { return nil }

        var path = parts.percentEncodedPath
        while path.hasSuffix("/") { path.removeLast() }
        let page = origin + path + "/"
        let token = parts.percentEncodedQueryItems?.first { $0.name == "token" && $0.value?.isEmpty == false }?.value
        guard let remembered = URL(string: page), let open = URL(string: token.map { page + "?token=" + $0 } ?? page)
        else { return nil }
        self.remembered = remembered
        self.open = open
    }

    /// - Returns: scheme, host and port of a web address, or nil for anything else.
    static func origin(of url: URL) -> String? {
        guard let scheme = url.scheme?.lowercased(), scheme == "https" || scheme == "http",
              let host = url.host(percentEncoded: true)?.lowercased(), !host.isEmpty
        else { return nil }
        let standard = scheme == "https" ? 443 : 80
        let port = url.port.flatMap { $0 == standard ? nil : ":\($0)" } ?? ""
        return "\(scheme)://\(host)\(port)"
    }
}

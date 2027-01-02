import XCTest
@testable import Gemseek

final class AddressTests: XCTestCase {
    /// The cases are shared with the Android app, so both accept and refuse the same addresses.
    func testReadsEverySharedCase() throws {
        let file = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "address-cases", withExtension: "tsv"))
        let cases = try String(contentsOf: file, encoding: .utf8).split(separator: "\n").filter { !$0.hasPrefix("#") }
        XCTAssertGreaterThan(cases.count, 10)
        for line in cases {
            let fields = line.split(separator: "\t", omittingEmptySubsequences: false).map(String.init)
            let address = Address(typed: fields[0])
            XCTAssertEqual(address?.open.absoluteString ?? "-", fields[1], "typed: \(fields[0])")
            XCTAssertEqual(address?.remembered.absoluteString ?? "-", fields[2], "typed: \(fields[0])")
        }
    }

    func testOriginIgnoresTheStandardPortAndLetterCase() throws {
        XCTAssertEqual(Address.origin(of: try XCTUnwrap(URL(string: "https://Laptop.example:443/a?b#c"))), "https://laptop.example")
        XCTAssertNil(Address.origin(of: try XCTUnwrap(URL(string: "about:blank"))))
    }
}

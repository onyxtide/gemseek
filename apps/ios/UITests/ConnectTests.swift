import XCTest

/// Runs on a simulator that reaches a real `gemseek web` at `http://localhost:3099`.
final class ConnectTests: XCTestCase {
    func testRefusesAnUnencryptedAddressThenShowsTheComputer() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()

        let field = app.textFields["address"]
        XCTAssertTrue(field.waitForExistence(timeout: 30))
        field.tap()
        field.typeText("http://192.168.1.20:3080\n")
        XCTAssertTrue(app.staticTexts["problem"].waitForExistence(timeout: 10))
        keepPicture(of: app)

        field.tap()
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 40))
        field.typeText("http://localhost:3099\n")
        let pairing = app.webViews.staticTexts.containing(NSPredicate(format: "label CONTAINS 'Pair this device'")).firstMatch
        XCTAssertTrue(pairing.waitForExistence(timeout: 60))
        XCTAssertTrue(app.navigationBars["localhost:3099"].exists)
        keepPicture(of: app)
    }

    /// Kept by CI, so that a person can look at the screens.
    private func keepPicture(of app: XCUIApplication) {
        let picture = XCTAttachment(screenshot: app.screenshot())
        picture.lifetime = .keepAlways
        add(picture)
    }
}

import SwiftUI

/// The first screen: one field for the address of the computer.
struct ConnectView: View {
    @State var typed: String
    let problem: String?
    let connect: (String) -> Void

    private let help = URL(string: "https://github.com/onyxtide/gemseek/blob/main/docs/phone.md")!

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Image("Mark").resizable().frame(width: 72, height: 72).accessibilityHidden(true)
                Text("Connect to your computer").font(.title.weight(.semibold)).padding(.top, 24)
                    .accessibilityAddTraits(.isHeader)
                Text("gemseek runs on your computer. This app opens it from here.")
                    .foregroundStyle(.secondary).padding(.top, 8)

                Text("Address of your computer").font(.subheadline.weight(.medium)).padding(.top, 32)
                TextField("laptop.example.ts.net", text: $typed)
                    .keyboardType(.URL).textContentType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                    .submitLabel(.go).onSubmit { connect(typed) }
                    .padding(14)
                    .background(.quaternary.opacity(0.5), in: .rect(cornerRadius: 10))
                    .padding(.top, 8)
                    .accessibilityLabel("Address of your computer")
                    .accessibilityIdentifier("address")
                if let problem {
                    Text(problem).font(.subheadline).foregroundStyle(.red).padding(.top, 8)
                        .accessibilityIdentifier("problem")
                }

                Button { connect(typed) } label: { Text("Connect").frame(maxWidth: .infinity).padding(.vertical, 6) }
                    .buttonStyle(.borderedProminent).padding(.top, 20)
                Link("How to set up the address", destination: help).frame(maxWidth: .infinity).padding(.top, 20)

                Text("gemseek is an independent open-source project, built on DeepSeek Harness. It is not affiliated with Google or DeepSeek.")
                    .font(.footnote).foregroundStyle(.secondary).padding(.top, 48)
            }
            .frame(maxWidth: 480, alignment: .leading)
            .padding(24)
            .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
    }
}

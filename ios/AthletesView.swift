// The athletes in a SwiftUI app: the same build as the web, served from the app bundle, so it works offline.
//
//   1. npm run build:humans
//   2. Drag dist-humans/ into the Xcode target as a folder reference (blue folder)
//   3. AthletesView(athlete: .nova, view: .full, isPlaying: true) { event in … }
//
// iOS 17 or later.
import SwiftUI
import UniformTypeIdentifiers
import WebKit

enum Athlete: String { case both, kai = "male", nova = "female" }
enum AthleteCamera: String { case film, full, face, grip, back }
enum AthleteWorld: String { case ultramarine, chalk, oxblood, noir }

enum AthleteEvent: Equatable {
    case ready
    case rep(athlete: Athlete, rep: Int, set: Int)
    case set(athlete: Athlete, set: Int)
    case failed(String)
}

struct AthletesView: UIViewRepresentable {
    var athlete: Athlete = .both
    var view: AthleteCamera = .full
    var world: AthleteWorld = .ultramarine
    var isPlaying = true
    var speed = 1.0
    var onEvent: (AthleteEvent) -> Void = { _ in }

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundleFiles(folder: "dist-humans"), forURLScheme: BundleFiles.scheme)
        config.userContentController.add(WeakHandler(context.coordinator), name: "gym3d")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.106, green: 0.184, blue: 0.753, alpha: 1)
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.navigationDelegate = context.coordinator
        context.coordinator.web = web
        context.coordinator.wanted = self
        web.load(URLRequest(url: startURL))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {
        context.coordinator.wanted = self
        context.coordinator.sync()
    }

    static func dismantleUIView(_ web: WKWebView, coordinator: Coordinator) {
        web.configuration.userContentController.removeScriptMessageHandler(forName: "gym3d")
        web.stopLoading()
    }

    private var startURL: URL {
        var parts = URLComponents()
        parts.scheme = BundleFiles.scheme
        parts.host = "app"
        parts.path = "/index.html"
        parts.queryItems = [.init(name: "tier", value: "mobile"), .init(name: "show", value: athlete.rawValue), .init(name: "world", value: world.rawValue)]
        if view != .film { parts.queryItems?.append(.init(name: "view", value: view.rawValue)) }
        return parts.url!
    }

    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        weak var web: WKWebView?
        var wanted: AthletesView?
        private var isReady = false
        private var sent: (Athlete, AthleteCamera, Bool, Double, AthleteWorld)?

        /// Sends only what changed, so a SwiftUI refresh never restarts a camera move.
        func sync() {
            guard isReady, let web, let wanted else { return }
            var calls: [String] = []
            if sent?.0 != wanted.athlete { calls.append("gym3d.show('\(wanted.athlete.rawValue)')") }
            if sent?.1 != wanted.view { calls.append(wanted.view == .film ? "gym3d.film(true)" : "gym3d.view('\(wanted.view.rawValue)')") }
            if sent?.2 != wanted.isPlaying { calls.append("gym3d.play(\(wanted.isPlaying))") }
            if sent?.3 != wanted.speed { calls.append("gym3d.speed(\(wanted.speed))") }
            if sent?.4 != wanted.world { calls.append("gym3d.world('\(wanted.world.rawValue)')") }
            sent = (wanted.athlete, wanted.view, wanted.isPlaying, wanted.speed, wanted.world)
            if !calls.isEmpty { web.evaluateJavaScript(calls.joined(separator: ";") + ";0") }
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any], let type = body["type"] as? String, let wanted else { return }
            let who = Athlete(rawValue: body["who"] as? String ?? "") ?? .both
            switch type {
            case "ready":
                isReady = true
                sent = nil
                sync()
                wanted.onEvent(.ready)
            case "rep": wanted.onEvent(.rep(athlete: who, rep: body["rep"] as? Int ?? 0, set: body["set"] as? Int ?? 1))
            case "set": wanted.onEvent(.set(athlete: who, set: body["set"] as? Int ?? 1))
            case "error": wanted.onEvent(.failed(body["message"] as? String ?? "Unknown error"))
            default: break
            }
        }

        /// iOS may end the web process under memory pressure: load again rather than show a blank view.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            isReady = false
            webView.reload()
        }
    }
}

/// WKUserContentController keeps its handler alive; this breaks the cycle.
@MainActor
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: (any WKScriptMessageHandler)?
    init(_ target: any WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

/// Serves a bundled folder on a private scheme. file:// cannot be used: WebKit blocks module scripts and fetch() there.
@MainActor
final class BundleFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "gym3d"
    private let root: URL

    init(folder: String) {
        root = Bundle.main.bundleURL.appending(path: folder, directoryHint: .isDirectory).standardizedFileURL
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = root.appending(path: url.path()).standardizedFileURL
        guard file.path().hasPrefix(root.path()), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let type = switch file.pathExtension {
        case "js": "text/javascript"
        case "glb": "model/gltf-binary"
        default: UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
        let headers = ["Content-Type": type, "Content-Length": String(data.count), "Access-Control-Allow-Origin": "*"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}

#Preview {
    AthletesView(athlete: .nova).ignoresSafeArea()
}

// Opens the three built savers side by side for 15 seconds so they can be looked at. Changes no settings.
import ScreenSaver
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let w = NSWindow(contentRect: NSRect(x: 60, y: 60, width: 1290, height: 840), styleMask: .borderless, backing: .buffered, defer: false); w.level = .floating
var views: [ScreenSaverView] = []
for (i, n) in ["Signature", "Sandias", "Monogram"].enumerated() {
    guard let b = Bundle(path: "\(CommandLine.arguments[1])/ARC \(n).saver"), b.load(), let c = b.principalClass as? ScreenSaverView.Type else { print(n, "FAILED to load"); continue }
    let f = [NSRect(x: 0, y: 425, width: 640, height: 415), NSRect(x: 0, y: 0, width: 640, height: 415), NSRect(x: 650, y: 0, width: 640, height: 415)][i]
    guard let v = c.init(frame: f, isPreview: false) else { print(n, "no view"); continue }
    w.contentView!.addSubview(v); v.startAnimation(); views.append(v); print(n, "ok")
}
w.orderFrontRegardless(); fflush(stdout)
DispatchQueue.main.asyncAfter(deadline: .now() + 15) { views.forEach { $0.stopAnimation() }; exit(0) }
app.run()

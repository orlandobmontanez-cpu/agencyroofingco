// Agency Roofing Co. screen savers (Sandias, Monogram, Signature). One source, built three times by build.sh.
// Each frame: warm black ground, the line art, and a band of rose gold light that slowly crosses it. It starts exactly on the matching wallpaper.
import ScreenSaver
import QuartzCore

@objc(CLASSNAME)
final class CLASSNAME: ScreenSaverView {
    private let W: CGFloat = 2560, H: CGFloat = 1664, period: CGFloat = 2300, angle: CGFloat = 24 * .pi / 180
    private let stage = CALayer(), art = CALayer(), ground = CALayer(), light = CAGradientLayer()
    private var built = false

    override init?(frame: NSRect, isPreview: Bool) {
        super.init(frame: frame, isPreview: isPreview)
        wantsLayer = true
        DistributedNotificationCenter.default().addObserver(self, selector: #selector(willStop), name: NSNotification.Name("com.apple.screensaver.willstop"), object: nil)
    }
    required init?(coder: NSCoder) { super.init(coder: coder) }
    deinit { DistributedNotificationCenter.default().removeObserver(self) }

    private func picture(_ name: String, _ ext: String) -> CGImage? {
        guard let u = Bundle(for: CLASSNAME.self).url(forResource: name, withExtension: ext), let s = CGImageSourceCreateWithURL(u as CFURL, nil) else { return nil }
        return CGImageSourceCreateImageAtIndex(s, 0, nil)
    }
    private func build() {
        guard !built, let root = layer else { return }
        built = true
        let full = CGRect(x: 0, y: 0, width: W, height: H)
        root.backgroundColor = CGColor(srgbRed: 20/255, green: 18/255, blue: 17/255, alpha: 1); root.masksToBounds = true
        stage.bounds = full; stage.isGeometryFlipped = true; root.addSublayer(stage)
        ground.frame = full; ground.contents = picture("bg", "jpg"); stage.addSublayer(ground)
        art.frame = full; stage.addSublayer(art)
        let base = CALayer(); base.frame = full; base.contents = picture("base", "png"); art.addSublayer(base)
        let shine = CALayer(); shine.frame = full; shine.contents = picture("shine", "png"); art.addSublayer(shine)
        let stops: [(CGFloat, CGFloat)] = [(0,1),(0.05,0.82),(0.13,0.3),(0.22,0.06),(0.34,0),(0.5,0.3),(0.58,0.12),(0.68,0),(0.84,0.1),(0.93,0.6)]
        var at: [NSNumber] = [], tone: [CGColor] = []
        for i in 0..<4 { for (o, a) in stops { at.append(NSNumber(value: Double((CGFloat(i) + o) / 4))); tone.append(CGColor(gray: 1, alpha: a)) } }
        at.append(1); tone.append(CGColor(gray: 1, alpha: 1))
        light.locations = at; light.colors = tone; light.startPoint = CGPoint(x: 0, y: 0.5); light.endPoint = CGPoint(x: 1, y: 0.5)
        light.bounds = CGRect(x: 0, y: 0, width: period * 4, height: 5200); light.position = CGPoint(x: W/2, y: H/2)
        light.setAffineTransform(CGAffineTransform(rotationAngle: angle))
        let mask = CALayer(); mask.frame = full; mask.addSublayer(light); shine.mask = mask
        layout2()
    }
    private func layout2() {
        CATransaction.begin(); CATransaction.setDisableActions(true)
        stage.position = CGPoint(x: bounds.midX, y: bounds.midY)
        let k = max(bounds.width / W, bounds.height / H); stage.setAffineTransform(CGAffineTransform(scaleX: k, y: k))
        CATransaction.commit()
    }
    override func setFrameSize(_ s: NSSize) { super.setFrameSize(s); if built { layout2() } }
    override func viewDidMoveToWindow() { super.viewDidMoveToWindow(); if window != nil { build() } }

    private func add(_ l: CALayer, _ key: String, _ from: Any, _ to: Any, _ secs: Double, back: Bool) {
        let a = CABasicAnimation(keyPath: key); a.fromValue = from; a.toValue = to; a.duration = secs; a.repeatCount = .infinity; a.isRemovedOnCompletion = false
        a.autoreverses = back; a.timingFunction = CAMediaTimingFunction(name: back ? .easeInEaseOut : .linear)
        a.preferredFrameRateRange = CAFrameRateRange(minimum: 24, maximum: 60, preferred: 60)
        l.add(a, forKey: key)
    }
    override func startAnimation() {
        super.startAnimation(); animationTimeInterval = 1; build()
        light.removeAllAnimations(); art.removeAllAnimations(); ground.removeAllAnimations()
        let c = CGPoint(x: W/2, y: H/2)
        add(light, "position", NSValue(point: c), NSValue(point: CGPoint(x: c.x + period * cos(angle), y: c.y + period * sin(angle))), 18, back: false)
        // Signature carries the name near the edge, so it zooms less and does not drift
        let still = Bundle(for: CLASSNAME.self).bundleIdentifier?.hasSuffix("Signature") ?? false
        add(art, "transform.scale", 1.0, still ? 1.06 : 1.16, 20, back: true)
        if !still { add(art, "position", NSValue(point: c), NSValue(point: CGPoint(x: c.x - 90, y: c.y + 50)), 20, back: true) }
        add(ground, "opacity", 1.0, 0.65, 9, back: true)
    }
    override func stopAnimation() { rest(); super.stopAnimation() }
    @objc private func willStop() { rest() }
    private func rest() { light.removeAllAnimations(); art.removeAllAnimations(); ground.removeAllAnimations() }
    override func animateOneFrame() {}
    override var hasConfigureSheet: Bool { false }
    override var configureSheet: NSWindow? { nil }
}

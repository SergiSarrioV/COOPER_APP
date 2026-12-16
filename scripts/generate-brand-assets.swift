// COOPER brand assets — three ascending rounded bars (escalera + growth chart)
// drawn with CoreGraphics. Palette from design-system/MASTER.md:
// accent #FF5C00, onAccent #180E05, cream #F6F1E8, black #000000.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

func color(_ hex: UInt32, alpha: CGFloat = 1) -> CGColor {
  CGColor(
    srgbRed: CGFloat((hex >> 16) & 0xFF) / 255,
    green: CGFloat((hex >> 8) & 0xFF) / 255,
    blue: CGFloat(hex & 0xFF) / 255,
    alpha: alpha)
}

// Geometry defined on a 1024 reference canvas, scaled to any size.
func drawBars(_ ctx: CGContext, canvas: CGFloat, scale: CGFloat, barColor: CGColor) {
  let s = canvas / 1024 * scale
  let barW: CGFloat = 176 * s
  let gap: CGFloat = 48 * s
  let heights: [CGFloat] = [220, 390, 560].map { $0 * s }
  let radius: CGFloat = 56 * s
  let totalW = barW * 3 + gap * 2
  let maxH = heights.max()!
  let x0 = (canvas - totalW) / 2
  let y0 = (canvas - maxH) / 2
  ctx.setFillColor(barColor)
  for (i, h) in heights.enumerated() {
    let rect = CGRect(x: x0 + CGFloat(i) * (barW + gap), y: y0, width: barW, height: h)
    ctx.addPath(CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil))
    ctx.fillPath()
  }
}

func makeImage(size: Int, background: CGColor?, barColor: CGColor, scale: CGFloat, file: String) {
  let ctx = CGContext(
    data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.setAllowsAntialiasing(true)
  if let bg = background {
    ctx.setFillColor(bg)
    ctx.fill(CGRect(x: 0, y: 0, width: size, height: size))
  }
  drawBars(ctx, canvas: CGFloat(size), scale: scale, barColor: barColor)
  let url = URL(fileURLWithPath: "/Users/sergisarrio/DEV/COOPER/assets/images/\(file)")
  let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
  CGImageDestinationFinalize(dest)
  print("wrote \(file) \(size)x\(size)")
}

let orange = color(0xFF5C00)
let ink = color(0x180E05)
let white = color(0xFFFFFF)

// iOS app icon: full-bleed orange, ink bars (iOS masks its own corners).
makeImage(size: 1024, background: orange, barColor: ink, scale: 1.0, file: "icon.png")
// Splash logo: orange bars on transparent — works over cream (light) and black (dark).
makeImage(size: 512, background: nil, barColor: orange, scale: 1.0, file: "splash-icon.png")
// Android adaptive: glyph inside the ~66% safe zone; background color comes from app.json.
makeImage(size: 1024, background: nil, barColor: ink, scale: 0.62, file: "android-icon-foreground.png")
makeImage(size: 1024, background: nil, barColor: white, scale: 0.62, file: "android-icon-monochrome.png")
// Web favicon.
makeImage(size: 96, background: orange, barColor: ink, scale: 1.0, file: "favicon.png")

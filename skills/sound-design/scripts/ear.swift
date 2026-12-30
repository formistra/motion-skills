// Names the sounds in audio files with the listener built into macOS. usage: ear [--list] [--win seconds] file...
import Foundation
import SoundAnalysis
import AVFoundation
class Obs: NSObject, SNResultsObserving {
  var best: [String: (Double, Double)] = [:]; var frames: [(Double, [(String, Double)])] = []
  func request(_ r: SNRequest, didProduce result: SNResult) {
    guard let c = result as? SNClassificationResult else { return }
    let t = c.timeRange.start.seconds
    for k in c.classifications where k.confidence > (best[k.identifier]?.0 ?? 0) { best[k.identifier] = (k.confidence, t) }
    frames.append((t, c.classifications.prefix(4).map { ($0.identifier, $0.confidence) }))
  }
}
var a = Array(CommandLine.arguments.dropFirst()); var win = 0.0, timeline = false
if a.first == "--list" { let r = try SNClassifySoundRequest(classifierIdentifier: .version1); print(r.knownClassifications.joined(separator: " ")); print(r.windowDurationConstraint); exit(0) }
if a.first == "--win" { win = Double(a[1])!; a.removeFirst(2) }
if a.first == "--timeline" { timeline = true; a.removeFirst() }
for f in a {
  do {
    let r = try SNClassifySoundRequest(classifierIdentifier: .version1)
    if win > 0 { r.windowDuration = CMTime(seconds: win, preferredTimescale: 48000) }
    r.overlapFactor = 0.75
    let an = try SNAudioFileAnalyzer(url: URL(fileURLWithPath: f)); let o = Obs(); try an.add(r, withObserver: o); an.analyze()
    if timeline { for (t, k) in o.frames { print(String(format: "%.2f", t), k.map { "\($0.0)=\(String(format: "%.2f", $0.1))" }.joined(separator: " ")) } }
    else { let s = o.best.sorted { $0.value.0 > $1.value.0 }.prefix(400).map { "\($0.key)=\(String(format: "%.2f", $0.value.0))" }; print((f as NSString).lastPathComponent, s.joined(separator: " ")) }
  } catch { print(f, "failed", error.localizedDescription) }
}

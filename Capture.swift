import Foundation
import ScreenCaptureKit
import AVFoundation
import CoreGraphics

func status(_ text: String) {
    FileHandle.standardOutput.write(Data((text + "\n").utf8))
}
func fail(_ error: Error) -> Never {
    FileHandle.standardError.write(Data(error.localizedDescription.utf8))
    exit(1)
}
final class Recorder: NSObject, SCRecordingOutputDelegate, SCStreamDelegate {
    let done = DispatchSemaphore(value: 0)
    func recordingOutputDidFinishRecording(_ recordingOutput: SCRecordingOutput) { done.signal() }
    func recordingOutput(_ recordingOutput: SCRecordingOutput, didFailWithError error: Error) { fail(error) }
    func stream(_ stream: SCStream, didStopWithError error: Error) { fail(error) }
}
func waitForInput() async -> String {
    await Task.detached { readLine() ?? "stop" }.value
}
func run() async throws {
    let a = CommandLine.arguments
    guard CGPreflightScreenCaptureAccess() || CGRequestScreenCaptureAccess() else { exit(1) }
    let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
    let windows = content.windows.filter { $0.windowLayer == 0 && $0.frame.width > 80 && $0.frame.height > 60 }
    if a[1] == "list" {
        var rows = content.displays.map { ["id":"d:\($0.displayID)", "name":"Tela \($0.displayID)"] }
        for w in windows {
            rows.append(["id":"w:\(w.windowID)", "name":(w.owningApplication?.applicationName ?? "Janela") + " · " + (w.title ?? "")])
        }
        FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: rows))
        return
    }
    guard a.count == 7, let fps = Int32(a[3]), let height = Int(a[4]) else { exit(1) }
    let filter: SCContentFilter
    if let w = windows.first(where: { "w:\($0.windowID)" == a[1] }) {
        filter = SCContentFilter(desktopIndependentWindow: w)
    } else if let d = content.displays.first(where: { "d:\($0.displayID)" == a[1] }) {
        filter = SCContentFilter(display: d, excludingWindows: [])
    } else { exit(1) }
    let config = SCStreamConfiguration()
    let rect = filter.contentRect
    let scale = min(CGFloat(filter.pointPixelScale), CGFloat(height)/rect.height, 3840/rect.width)
    config.width = max(2,Int(rect.width*scale)/2*2)
    config.height = max(2,Int(rect.height*scale)/2*2)
    config.minimumFrameInterval = CMTime(value: 1, timescale: fps)
    config.capturesAudio = a[5] == "1"
    config.showsCursor = true
    let dest = URL(fileURLWithPath:a[2])
    let dir = dest.deletingLastPathComponent().appendingPathComponent(".mare-" + UUID().uuidString)
    let fm = FileManager.default
    try fm.createDirectory(at: dir, withIntermediateDirectories:false)
    var parts = [String]()
    while true {
        let handler = Recorder()
        let stream = SCStream(filter:filter, configuration:config, delegate:handler)
        let output = SCRecordingOutputConfiguration()
        let name = "part\(parts.count).mp4"
        output.outputURL = dir.appendingPathComponent(name)
        output.outputFileType = .mp4
        output.videoCodecType = .h264
        let rec = SCRecordingOutput(configuration:output, delegate:handler)
        try stream.addRecordingOutput(rec)
        try await stream.startCapture()
        status("Recording")
        var action = await waitForInput()
        while action != "pause" && action != "stop" { action = await waitForInput() }
        try await stream.stopCapture()
        let finished = await Task.detached { handler.done.wait(timeout:.now()+30) == .success }.value
        guard finished else { exit(1) }
        parts.append(name)
        if action == "stop" { break }
        status("Paused")
        if await waitForInput() != "resume" { break }
    }
    status("Finishing")
    if parts.count == 1 {
        try fm.moveItem(at:dir.appendingPathComponent(parts[0]),to:dest)
    } else {
        try parts.map { "file " + $0 }.joined(separator:"\n").write(to:dir.appendingPathComponent("list.txt"),atomically:true,encoding:.utf8)
        let p = Process()
        p.executableURL = URL(fileURLWithPath:a[0]).deletingLastPathComponent().appendingPathComponent("ffmpeg")
        p.currentDirectoryURL = dir
        p.arguments = ["-nostdin","-loglevel","error","-n","-f","concat","-safe","1","-i","list.txt","-c","copy","joined.mp4"]
        try p.run()
        p.waitUntilExit()
        guard p.terminationStatus == 0 else { exit(1) }
        try fm.moveItem(at:dir.appendingPathComponent("joined.mp4"),to:dest)
    }
    try? fm.removeItem(at:dir)
}
@main struct Capture {
    static func main() async {
        do { try await run() } catch { fail(error) }
    }
}

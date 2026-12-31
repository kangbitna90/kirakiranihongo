import Foundation
import UIKit
import WidgetKit

// 잠금화면 위젯에 단어 넘기기 (2026-12-31)
// 웹 화면(app.js 의 vlkWidget)이 Library/lockword/widget.json 에 써 둔 단어 목록을
// 위젯과 같이 쓰는 폴더(App Group)로 옮기고 위젯을 새로 그리게 한다.
enum KiraWidgetBridge {
    static let group = "group.com.kirakiranihongo.app"
    private static var started = false

    static func start() {
        if started { return }
        started = true
        let nc = NotificationCenter.default
        for name in [UIApplication.didBecomeActiveNotification, UIApplication.willResignActiveNotification, UIApplication.didEnterBackgroundNotification] {
            nc.addObserver(forName: name, object: nil, queue: .main) { _ in sync() }
        }
        sync()
    }

    static func sync() {
        let fm = FileManager.default
        guard let lib = fm.urls(for: .libraryDirectory, in: .userDomainMask).first else { return }
        let dir = fm.containerURL(forSecurityApplicationGroupIdentifier: group)
        var ok = false
        if let dir = dir {
            // 같이 쓰는 폴더에 실제로 쓸 수 있는지 본다 (권한이 빠지면 여기서 막힌다)
            let probe = dir.appendingPathComponent("probe.txt")
            ok = (try? Data("1".utf8).write(to: probe, options: .atomic)) != nil
        }
        // 앱 화면(app.js 의 위젯 안내)이 읽어 연결 여부를 알려 준다
        let st = lib.appendingPathComponent("lockword/widget-status.json")
        try? fm.createDirectory(at: st.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? Data("{\"ok\":\(ok)}".utf8).write(to: st, options: .atomic)
        guard ok, let dir = dir,
              let data = try? Data(contentsOf: lib.appendingPathComponent("lockword/widget.json"))
        else { return }
        let out = dir.appendingPathComponent("widget.json")
        if (try? Data(contentsOf: out)) == data { return }
        do {
            try data.write(to: out, options: .atomic)
            WidgetCenter.shared.reloadAllTimelines()
        } catch {}
    }
}

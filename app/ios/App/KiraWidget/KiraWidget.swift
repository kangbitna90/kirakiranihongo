import WidgetKit
import SwiftUI

// 잠금화면 위젯 (2026-12-31)
// 단어 목록은 앱이 공유 폴더(App Group)에 넣어 둔 widget.json 에서 읽는다.
//   { "min": 30, "words": [["学ぶ","まなぶ","배우다"], …] }
// 공유 폴더를 못 읽으면 위젯에 같이 넣어 둔 무료 단어(words.json)를 쓴다.
// 배경화면은 건드리지 않는다. 정한 분마다 다음 단어로 넘어간다.

struct KiraWord {
    let word: String
    let read: String
    let mean: String
}

enum KiraWidgetData {
    static let group = "group.com.kirakiranihongo.app"

    static func parse(_ raw: Data?) -> (words: [KiraWord], minutes: Int)? {
        guard let raw = raw,
              let obj = (try? JSONSerialization.jsonObject(with: raw)) as? [String: Any],
              let list = obj["words"] as? [[String]]
        else { return nil }
        let words = list.compactMap { a -> KiraWord? in
            guard a.count >= 3, !a[0].isEmpty else { return nil }
            return KiraWord(word: a[0], read: a[1] == a[0] ? "" : a[1], mean: a[2])
        }
        if words.isEmpty { return nil }
        let m = (obj["min"] as? NSNumber)?.intValue ?? 30
        return (words, max(5, min(m, 24 * 60)))
    }

    static func load() -> (words: [KiraWord], minutes: Int) {
        if let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group),
           let got = parse(try? Data(contentsOf: dir.appendingPathComponent("widget.json"))) {
            return got
        }
        if let url = Bundle.main.url(forResource: "words", withExtension: "json"),
           let got = parse(try? Data(contentsOf: url)) {
            return got
        }
        return ([KiraWord(word: "約束", read: "やくそく", mean: "약속")], 30)
    }
}

struct KiraEntry: TimelineEntry {
    let date: Date
    let word: KiraWord
}

struct KiraProvider: TimelineProvider {
    func placeholder(in context: Context) -> KiraEntry {
        KiraEntry(date: Date(), word: KiraWord(word: "約束", read: "やくそく", mean: "약속"))
    }

    func getSnapshot(in context: Context, completion: @escaping (KiraEntry) -> Void) {
        let data = KiraWidgetData.load()
        completion(KiraEntry(date: Date(), word: data.words[0]))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<KiraEntry>) -> Void) {
        let data = KiraWidgetData.load()
        let step = TimeInterval(data.minutes * 60)
        // 시각으로 차례를 정한다(다시 불러도 같은 시각에는 같은 단어)
        let slot = Int(Date().timeIntervalSince1970 / step)
        var entries: [KiraEntry] = []
        let count = min(48, max(2, Int(24 * 3600 / step)))
        for i in 0..<count {
            let at = Date(timeIntervalSince1970: TimeInterval(slot + i) * step)
            entries.append(KiraEntry(date: at, word: data.words[(slot + i) % data.words.count]))
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

extension View {
    @ViewBuilder func kiraBackground() -> some View {
        if #available(iOSApplicationExtension 17.0, *) {
            self.containerBackground(for: .widget) { Color.clear }
        } else {
            self
        }
    }
}

struct KiraWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: KiraEntry

    var body: some View {
        switch family {
        case .accessoryInline:
            Text(entry.word.read.isEmpty
                 ? "\(entry.word.word) \(entry.word.mean)"
                 : "\(entry.word.word) \(entry.word.read) \(entry.word.mean)")
        default:
            VStack(alignment: .center, spacing: 0) {
                if !entry.word.read.isEmpty {
                    Text(entry.word.read)
                        .font(.system(size: 11, weight: .medium))
                        .lineLimit(1)
                        .minimumScaleFactor(0.6)
                }
                Text(entry.word.word)
                    .font(.system(size: 26, weight: .bold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.4)
                Text(entry.word.mean)
                    .font(.system(size: 13, weight: .semibold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
        }
    }
}

struct KiraWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KiraWordWidget", provider: KiraProvider()) { entry in
            KiraWidgetView(entry: entry).kiraBackground()
        }
        .configurationDisplayName("키라키라 단어")
        .description("고른 급수의 단어가 잠금화면에 떠요.")
        .supportedFamilies([.accessoryRectangular, .accessoryInline])
    }
}

// 빈 칸: 아무것도 안 보이는 작은 위젯. 줄에 [빈 칸][단어][빈 칸]으로 넣으면 단어가 가운데로 온다
struct KiraSpacerEntry: TimelineEntry { let date: Date }

struct KiraSpacerProvider: TimelineProvider {
    func placeholder(in context: Context) -> KiraSpacerEntry { KiraSpacerEntry(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (KiraSpacerEntry) -> Void) { completion(KiraSpacerEntry(date: Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<KiraSpacerEntry>) -> Void) {
        completion(Timeline(entries: [KiraSpacerEntry(date: Date())], policy: .never))
    }
}

struct KiraSpacerWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KiraSpacerWidget", provider: KiraSpacerProvider()) { _ in
            Color.clear.kiraBackground()
        }
        .configurationDisplayName("빈 칸")
        .description("단어 양옆에 하나씩 넣으면 단어가 가운데로 와요.")
        .supportedFamilies([.accessoryCircular])
    }
}

@main
struct KiraWidgets: WidgetBundle {
    var body: some Widget {
        KiraWidget()
        KiraSpacerWidget()
    }
}

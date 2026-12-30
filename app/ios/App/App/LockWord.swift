import AppIntents
import UIKit
import UniformTypeIdentifiers

// 잠금화면에 단어 띄우기 (2026-12-30)
// 웹 화면(app.js 의 vlkWrite)이 Library/lockword 폴더에 미리 만들어 둔 파일을 겹쳐 그림 한 장을 만든다.
//   bg.jpg      배경(화면 크기)
//   w0.png …    단어 그림(투명 바탕)
//   config.json { w, h 화면 크기(px), cx, cy 단어 가운데 자리(px), n 단어 그림 수 }
// 단축어 앱에서 이 동작 뒤에 '배경화면 설정'을 이어 붙여 쓴다. 아이폰은 앱이 배경화면을 직접 바꾸지 못한다.

@available(iOS 16.0, *)
struct KiraLockNotReady: Error, CustomLocalizedStringResourceConvertible {
    var localizedStringResource: LocalizedStringResource {
        "키라키라 앱의 '잠금화면에 단어 띄우기'에서 먼저 '잠금화면에 쓰기'를 눌러 주세요."
    }
}

@available(iOS 16.0, *)
enum KiraLockWord {
    static func render() throws -> Data {
        let fm = FileManager.default
        guard let lib = fm.urls(for: .libraryDirectory, in: .userDomainMask).first else { throw KiraLockNotReady() }
        let dir = lib.appendingPathComponent("lockword", isDirectory: true)
        guard let raw = try? Data(contentsOf: dir.appendingPathComponent("config.json")),
              let cfg = (try? JSONSerialization.jsonObject(with: raw)) as? [String: Any],
              let w = (cfg["w"] as? NSNumber)?.doubleValue,
              let h = (cfg["h"] as? NSNumber)?.doubleValue,
              let cx = (cfg["cx"] as? NSNumber)?.doubleValue,
              let cy = (cfg["cy"] as? NSNumber)?.doubleValue,
              let n = (cfg["n"] as? NSNumber)?.intValue,
              w > 0, h > 0, n > 0,
              let bg = UIImage(contentsOfFile: dir.appendingPathComponent("bg.jpg").path)
        else { throw KiraLockNotReady() }

        // 차례대로 한 장씩 넘긴다(끝까지 가면 처음으로)
        let defaults = UserDefaults.standard
        let key = "kiraLockWordIndex"
        var index = defaults.integer(forKey: key)
        if index < 0 || index >= n { index = 0 }
        defaults.set((index + 1) % n, forKey: key)

        guard let word = UIImage(contentsOfFile: dir.appendingPathComponent("w\(index).png").path) else { throw KiraLockNotReady() }

        let size = CGSize(width: w, height: h)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let image = UIGraphicsImageRenderer(size: size, format: format).image { _ in
            bg.draw(in: CGRect(origin: .zero, size: size))
            let ww = word.size.width * word.scale
            let wh = word.size.height * word.scale
            word.draw(in: CGRect(x: cx - ww / 2, y: cy - wh / 2, width: ww, height: wh))
        }
        guard let data = image.jpegData(compressionQuality: 0.92) else { throw KiraLockNotReady() }
        return data
    }
}

@available(iOS 16.0, *)
struct KiraWordWallpaperIntent: AppIntent {
    static let title: LocalizedStringResource = "단어 배경화면 만들기"
    static let description = IntentDescription("고른 급수의 단어를 얹은 배경화면 그림을 한 장 만듭니다. 바로 뒤에 '배경화면 설정' 동작을 이어 붙여 쓰세요.")
    static let openAppWhenRun: Bool = false

    func perform() async throws -> some IntentResult & ReturnsValue<IntentFile> {
        let data = try KiraLockWord.render()
        let file = IntentFile(data: data, filename: "kirakira-word.jpg", type: .jpeg)
        return .result(value: file)
    }
}

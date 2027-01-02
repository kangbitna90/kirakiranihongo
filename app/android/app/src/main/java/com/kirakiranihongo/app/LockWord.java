package com.kirakiranihongo.app;

import android.app.WallpaperManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;

import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;

// 잠금화면에 단어 띄우기 (안드로이드, 2027-01-02)
// 웹 화면(app.js 의 vlkWrite)이 앱 안 files/lockword 폴더에 미리 만들어 둔 파일을 겹쳐 잠금화면 배경으로 넣는다.
//   bg.jpg      배경(화면 크기)
//   w0.png …    단어 그림(투명 바탕)
//   config.json { w, h 화면 크기(px), cx, cy 단어 가운데 자리(px), n 단어 그림 수 }
// 아이폰(LockWord.swift)은 단축어가 배경을 바꾸지만, 안드로이드는 앱이 직접 바꾼다.
final class LockWord {
    static final String PREFS = "kiraLockWord";
    static final String KEY_INDEX = "index";

    private LockWord() {}

    // 다음 단어를 얹은 그림을 만들어 잠금화면 배경으로 넣는다. 준비된 파일이 없으면 false.
    static synchronized boolean apply(Context ctx) throws Exception {
        File dir = new File(ctx.getFilesDir(), "lockword");
        File cfgFile = new File(dir, "config.json");
        if (!cfgFile.isFile()) return false;
        JSONObject cfg = new JSONObject(read(cfgFile));
        int w = cfg.optInt("w"), h = cfg.optInt("h"), n = cfg.optInt("n");
        double cx = cfg.optDouble("cx"), cy = cfg.optDouble("cy");
        if (w <= 0 || h <= 0 || n <= 0) return false;

        Bitmap bg = BitmapFactory.decodeFile(new File(dir, "bg.jpg").getPath());
        if (bg == null) return false;

        // 차례대로 한 장씩 넘긴다(끝까지 가면 처음으로)
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int index = sp.getInt(KEY_INDEX, 0);
        if (index < 0 || index >= n) index = 0;
        Bitmap word = BitmapFactory.decodeFile(new File(dir, "w" + index + ".png").getPath());
        if (word == null) { bg.recycle(); return false; }

        Bitmap out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        Paint p = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
        c.drawBitmap(bg, null, new Rect(0, 0, w, h), p);
        c.drawBitmap(word, (float) (cx - word.getWidth() / 2.0), (float) (cy - word.getHeight() / 2.0), p);
        bg.recycle();
        word.recycle();

        WallpaperManager wm = WallpaperManager.getInstance(ctx);
        try {
            wm.setBitmap(out, null, true, WallpaperManager.FLAG_LOCK);
        } finally {
            out.recycle();
        }
        sp.edit().putInt(KEY_INDEX, (index + 1) % n).apply();
        return true;
    }

    private static String read(File f) throws Exception {
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[(int) f.length()];
            int off = 0, r;
            while (off < buf.length && (r = in.read(buf, off, buf.length - off)) > 0) off += r;
            return new String(buf, 0, off, StandardCharsets.UTF_8);
        }
    }
}

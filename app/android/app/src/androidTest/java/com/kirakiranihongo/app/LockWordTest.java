package com.kirakiranihongo.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

import android.app.WallpaperManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

// 잠금화면 배경이 실제로 바뀌는지 기기(에뮬레이터)에서 확인한다.
@RunWith(AndroidJUnit4.class)
public class LockWordTest {
    private static final int W = 1080, H = 2400;

    private static void save(Bitmap b, File f, Bitmap.CompressFormat fmt) throws Exception {
        try (FileOutputStream o = new FileOutputStream(f)) { b.compress(fmt, 92, o); }
    }

    private static Bitmap word(String read, String w, String mean) {
        Bitmap b = Bitmap.createBitmap(900, 520, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(Color.WHITE); p.setTextAlign(Paint.Align.CENTER); p.setFakeBoldText(true);
        p.setTextSize(66); c.drawText(read, 450, 110, p);
        p.setTextSize(220); c.drawText(w, 450, 330, p);
        p.setTextSize(90); c.drawText(mean, 450, 460, p);
        return b;
    }

    @Test
    public void appliesLockWallpaperAndAdvances() throws Exception {
        Context ctx = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("com.kirakiranihongo.app", ctx.getPackageName());
        File dir = new File(ctx.getFilesDir(), "lockword");
        if (dir.isDirectory()) for (File f : dir.listFiles()) f.delete();
        ctx.getSharedPreferences(LockWord.PREFS, Context.MODE_PRIVATE).edit().clear().commit();

        // 준비된 파일이 없으면 아무것도 하지 않는다
        assertFalse(LockWord.apply(ctx));

        assertTrue(dir.mkdirs() || dir.isDirectory());
        Bitmap bg = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Paint p = new Paint();
        p.setShader(new LinearGradient(0, 0, 0, H, new int[] { 0xFF7FB2D9, 0xFFCFE3EE, 0xFF6F8F5A, 0xFF3F6B3C }, new float[] { 0f, .45f, .46f, 1f }, Shader.TileMode.CLAMP));
        new Canvas(bg).drawRect(0, 0, W, H, p);
        save(bg, new File(dir, "bg.jpg"), Bitmap.CompressFormat.JPEG);
        save(word("やくそく", "約束", "약속"), new File(dir, "w0.png"), Bitmap.CompressFormat.PNG);
        save(word("にほん", "日本", "일본"), new File(dir, "w1.png"), Bitmap.CompressFormat.PNG);
        String cfg = "{\"w\":" + W + ",\"h\":" + H + ",\"cx\":" + (W / 2) + ",\"cy\":" + (int) (H * .62) + ",\"n\":2}";
        try (FileOutputStream o = new FileOutputStream(new File(dir, "config.json"))) { o.write(cfg.getBytes(StandardCharsets.UTF_8)); }

        WallpaperManager wm = WallpaperManager.getInstance(ctx);
        assertTrue(wm.isWallpaperSupported());
        assertTrue(wm.isSetWallpaperAllowed());

        assertTrue(LockWord.apply(ctx));
        int first = wm.getWallpaperId(WallpaperManager.FLAG_LOCK);
        assertTrue("잠금화면 배경이 따로 정해져야 한다", first > 0);
        assertEquals(1, ctx.getSharedPreferences(LockWord.PREFS, Context.MODE_PRIVATE).getInt(LockWord.KEY_INDEX, -1));

        assertTrue(LockWord.apply(ctx));
        int second = wm.getWallpaperId(WallpaperManager.FLAG_LOCK);
        assertNotEquals("다음 단어로 다시 바뀌어야 한다", first, second);
        assertEquals(0, ctx.getSharedPreferences(LockWord.PREFS, Context.MODE_PRIVATE).getInt(LockWord.KEY_INDEX, -1)); // 끝까지 가면 처음으로
    }
}

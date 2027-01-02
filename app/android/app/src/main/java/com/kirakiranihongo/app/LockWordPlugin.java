package com.kirakiranihongo.app;

import android.app.WallpaperManager;
import android.content.Context;

import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

// 웹 화면에서 부르는 창구: apply(지금 바꾸기), schedule(자동으로 바꾸기), cancel(그만 바꾸기)
@CapacitorPlugin(name = "LockWord")
public class LockWordPlugin extends Plugin {
    private static final String WORK = "kiraLockWord";
    private final ExecutorService bg = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void apply(PluginCall call) {
        final Context ctx = getContext().getApplicationContext();
        if (call.getBoolean("restart", false)) {
            ctx.getSharedPreferences(LockWord.PREFS, Context.MODE_PRIVATE).edit().putInt(LockWord.KEY_INDEX, 0).apply();
        }
        bg.execute(() -> {
            try {
                WallpaperManager wm = WallpaperManager.getInstance(ctx);
                if (!wm.isWallpaperSupported() || !wm.isSetWallpaperAllowed()) { call.reject("이 휴대폰은 앱이 배경화면을 바꿀 수 없게 되어 있어요.", "NOT_ALLOWED"); return; }
                if (!LockWord.apply(ctx)) { call.reject("단어 그림이 아직 없어요.", "NOT_READY"); return; }
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? "바꾸지 못했어요." : e.getMessage(), "FAILED", e);
            }
        });
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        int minutes = Math.max(15, call.getInt("minutes", 60)); // 안드로이드가 허락하는 가장 짧은 간격은 15분
        PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(LockWordWorker.class, minutes, TimeUnit.MINUTES)
            .setInitialDelay(minutes, TimeUnit.MINUTES)
            .build();
        WorkManager.getInstance(getContext().getApplicationContext())
            .enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE, req);
        JSObject out = new JSObject();
        out.put("minutes", minutes);
        call.resolve(out);
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        WorkManager.getInstance(getContext().getApplicationContext()).cancelUniqueWork(WORK);
        call.resolve();
    }
}

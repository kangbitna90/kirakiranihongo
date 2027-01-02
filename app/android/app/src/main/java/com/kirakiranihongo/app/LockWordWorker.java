package com.kirakiranihongo.app;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

// 정한 간격마다 잠금화면 단어를 다음 것으로 바꾼다(WorkManager 가 부른다).
public class LockWordWorker extends Worker {
    public LockWordWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        try {
            LockWord.apply(getApplicationContext());
        } catch (Exception e) {
            // 한 번 실패해도 다음 차례에 다시 해 본다
        }
        return Result.success();
    }
}

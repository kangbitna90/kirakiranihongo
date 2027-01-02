package com.kirakiranihongo.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LockWordPlugin.class); // 잠금화면에 단어 띄우기
        super.onCreate(savedInstanceState);
    }
}

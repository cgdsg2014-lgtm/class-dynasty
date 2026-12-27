package com.classdynasty.game;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /**
     * 硬件返回键：先让 Web 层关闭一层界面（小游戏/确认条/对话/抽屉）；
     * 如果当前已经回到游戏主画面，则把应用移到后台而不是直接结束 Activity，
     * 让 WebView 停留在内存中并触发页面隐藏/自动存档，避免当天进度丢失。
     */
    @Override
    public void onBackPressed() {
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        if (webView == null) {
            moveTaskToBack(true);
            return;
        }
        webView.evaluateJavascript(
            "(window.__cdHandleBack ? window.__cdHandleBack() : false)",
            value -> {
                boolean handled = "true".equals(value);
                if (!handled) {
                    moveTaskToBack(true);
                }
            }
        );
    }
}

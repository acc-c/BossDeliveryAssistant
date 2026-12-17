try {
  importScripts("storage.js");
  importScripts("ai-background.js");
} catch (error) {
  console.error("[Boss直聘投递助手] storage.js 加载失败:", error);
}

function showNotification(title, message) {
  try {
    chrome.notifications.create({
      type: "basic",
      iconUrl: "icons/icon48.png",
      title,
      message,
      priority: 2
    });
  } catch {}
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  switch (message.type) {
    case "POPUP_LOG":
    case "STATS_CHANGED":
      break;
    case "STOP":
      Storage.updateState({ isRunning: false });
      break;
    case "PAUSE":
      Storage.updateState({ isRunning: false, pausedOnCaptcha: true });
      showNotification("已暂停", "检测到风控/验证码，投递已自动暂停，请手动处理后再继续");
      break;
    case "DELIVERY_STOPPED":
      Storage.getState().then((state) => {
        showNotification(
          "Boss直聘投递助手 · 投递已停止",
          `${message.reason || "投递已停止"}\n今日已打招呼 ${state.todayCount} 次，发简历 ${state.todayResumeCount || 0} 次`
        );
      });
      break;
    case "GET_STATE":
      Storage.getState().then(respond);
      return true;
  }
});

chrome.alarms.create("dailyReset", { periodInMinutes: 1440 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "dailyReset") await Storage.initToday();
});

chrome.runtime.onStartup.addListener(async () => {
  await Storage.initToday();
  await Storage.updateState({ isRunning: false, pausedOnCaptcha: false });
});

chrome.runtime.onInstalled.addListener(async () => {
  await Storage.initToday();
});

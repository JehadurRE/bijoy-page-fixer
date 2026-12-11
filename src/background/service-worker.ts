const MENU_ID = "convert-bijoy-selection";

function registerMenu(): void {
  chrome.contextMenus.create(
    {
      id: MENU_ID,
      title: "Convert selected Bijoy to Unicode",
      contexts: ["selection"],
    },
    () => {
      // The menu already exists after the worker wakes up again.
      void chrome.runtime.lastError;
    },
  );
}

chrome.runtime.onInstalled.addListener(() => {
  registerMenu();
});

registerMenu();

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || tab?.id == null) return;
  void chrome.tabs.sendMessage(tab.id, { type: "CONVERT_SELECTION" });
});

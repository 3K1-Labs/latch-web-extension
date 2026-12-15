/**
 * Open a signed MoonPay buy link from latch-api in a new tab.
 *
 * The URL is opened exactly as received: MoonPay's signature covers the whole
 * query string, and the link is tied to the IP that requested it. The extension
 * never builds MoonPay URLs itself; it has no secret key to sign them with.
 */
export async function openMoonPayWidgetTab(widgetUrl: string): Promise<void> {
  await chrome.tabs.create({ url: widgetUrl })
}

// Initialize statistics
export async function initializeStats() {

    const result = await chrome.storage.local.get([
        "blockedCount"
    ]);

    if (result.blockedCount === undefined) {

        await chrome.storage.local.set({
            blockedCount: 0
        });

    }

}


// Retrieve blocked count
export async function getBlockedCount() {

    const result = await chrome.storage.local.get([
        "blockedCount"
    ]);

    return result.blockedCount || 0;

}


// Update badge
async function updateBadge(count) {

    await chrome.action.setBadgeText({
        text: count.toString()
    });

    await chrome.action.setBadgeBackgroundColor({
        color: "#FFB5B7"
    });

}


// Increment blocked count
export async function incrementBlockedCount() {

    const currentCount = await getBlockedCount();

    const updatedCount = currentCount + 1;

    await chrome.storage.local.set({
        blockedCount: updatedCount
    });

    await updateBadge(updatedCount);

    return updatedCount;

}


// Development-only statistics listener
export function registerDebugStatsListener() {

    chrome.declarativeNetRequest.onRuleMatchedDebug.addListener(
        async (info) => {

            console.log(
                `Matched Rule ${info.rule.ruleId}: ${info.request.url}`
            );

            await incrementBlockedCount();

        }
    );

}
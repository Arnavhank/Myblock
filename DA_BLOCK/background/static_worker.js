import { initializeSettings } from "../src/settings_manager.js";

import {
    initializeRuleManager,
    setProtection,
    addWebsiteToAllowlist,
    removeWebsiteFromAllowlist,
    getCustomRules,
    addCustomRule,
    removeCustomRule
} from "../src/rule_manager.js";

import {
    initializeStats,
    registerDebugStatsListener
} from "../src/stats_manager.js";

async function initializeMyBlock() {
    try {
        await initializeSettings();
        await initializeStats();
        await initializeRuleManager();

        console.log("MyBlock initialized successfully.");
    } catch (error) {
        console.error("MyBlock initialization failed:", error);
    }
}

chrome.runtime.onInstalled.addListener(() => {
    initializeMyBlock();
});

chrome.runtime.onStartup.addListener(() => {
    initializeMyBlock();
});

try {
    registerDebugStatsListener();
} catch (error) {
    console.error("Debug statistics listener unavailable:", error);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    (async () => {
        try {
            let result;

            switch (message.type) {
                case "SET_PROTECTION":
                    await setProtection(message.enabled);
                    break;

                case "ADD_ALLOWLIST":
                    result = await addWebsiteToAllowlist(message.domain);
                    break;

                case "REMOVE_ALLOWLIST":
                    result = await removeWebsiteFromAllowlist(message.domain);
                    break;

                case "GET_CUSTOM_RULES":
                    result = await getCustomRules();
                    break;

                case "ADD_CUSTOM_RULE":
                    result = await addCustomRule(message.domain);
                    break;

                case "REMOVE_CUSTOM_RULE":
                    result = await removeCustomRule(message.domain);
                    break;

                default:
                    throw new Error("Unknown message type.");
            }

            if (
                message.type === "GET_CUSTOM_RULES" ||
                message.type === "ADD_CUSTOM_RULE" ||
                message.type === "REMOVE_CUSTOM_RULE"
            ) {
                sendResponse({
                    success: true,
                    rules: result
                });
            } else {
                sendResponse({
                    success: true,
                    data: result
                });
            }

        } catch (error) {
            console.error("MyBlock message error:", error);

            sendResponse({
                success: false,
                error: error.message
            });
        }
    })();

    return true;
});
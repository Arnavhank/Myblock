import { getSettings } from "./settings_manager.js";
import { getFilterRules } from "./filter_list_manager.js";

const ALLOWLIST_RULE_START_ID = 2000;
const CUSTOM_RULE_START_ID = 3000;
const CUSTOM_RULES_STORAGE_KEY = "customBlockedDomains";

function normalizeDomain(input) {
    if (typeof input !== "string") {
        throw new Error("Domain must be text.");
    }

    let domain = input.trim().toLowerCase();

    domain = domain.replace(/^https?:\/\//, "");

    if (
        domain.includes("/") ||
        domain.includes("?") ||
        domain.includes("#") ||
        domain.includes(":")
    ) {
        throw new Error("Enter a domain only, not a complete URL.");
    }

    domain = domain.replace(/\.$/, "");

    try {
        domain = new URL(`https://${domain}`).hostname;
    } catch {
        throw new Error("Invalid domain.");
    }

    const domainPattern =
        /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

    if (!domainPattern.test(domain)) {
        throw new Error("Please enter a valid domain, e.g. example.com.");
    }

    return domain;
}

export async function getCustomRules() {
    const result = await chrome.storage.local.get(
        CUSTOM_RULES_STORAGE_KEY
    );

    return result[CUSTOM_RULES_STORAGE_KEY] || [];
}

function createAllowlistRules(allowlist) {
    return allowlist.map((domain, index) => ({
        id: ALLOWLIST_RULE_START_ID + index,
        priority: 100,
        action: {
            type: "allowAllRequests"
        },
        condition: {
            initiatorDomains: [domain],
            resourceTypes: ["main_frame"]
        }
    }));
}

function createCustomBlockingRules(domains) {
    return domains.map((domain, index) => ({
        id: CUSTOM_RULE_START_ID + index,
        priority: 2,
        action: {
            type: "block"
        },
        condition: {
            urlFilter: `||${domain}^`
        }
    }));
}

export async function applyRules() {
    const settings = await getSettings();

    const existingRules =
        await chrome.declarativeNetRequest.getDynamicRules();

    const removeRuleIds = existingRules.map(rule => rule.id);

    let addRules = [];

    if (settings.protectionEnabled) {
        const filterRules = getFilterRules();

        const allowlistRules =
            createAllowlistRules(settings.allowlist);

        const customDomains = await getCustomRules();

        const customBlockingRules =
            createCustomBlockingRules(customDomains);

        addRules = [
            ...filterRules,
            ...allowlistRules,
            ...customBlockingRules
        ];
    }

    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds,
        addRules
    });

    await chrome.declarativeNetRequest.updateEnabledRulesets({
        enableRuleSetIds: settings.protectionEnabled
            ? ["ruleset_1"]
            : [],
        disableRuleSetIds: settings.protectionEnabled
            ? []
            : ["ruleset_1"]
    });
}

export async function initializeRuleManager() {
    await applyRules();
}

export async function setProtection(enabled) {
    if (typeof enabled !== "boolean") {
        throw new Error("Invalid protection setting.");
    }

    await chrome.storage.local.set({
        protectionEnabled: enabled
    });

    await applyRules();
}

export async function addWebsiteToAllowlist(domain) {
    const normalizedDomain = normalizeDomain(domain);

    const settings = await getSettings();

    if (!settings.allowlist.includes(normalizedDomain)) {
        settings.allowlist.push(normalizedDomain);

        await chrome.storage.local.set({
            allowlist: settings.allowlist
        });
    }

    await applyRules();

    return settings.allowlist;
}

export async function removeWebsiteFromAllowlist(domain) {
    const normalizedDomain = normalizeDomain(domain);

    const settings = await getSettings();

    const updatedList = settings.allowlist.filter(
        site => site !== normalizedDomain
    );

    await chrome.storage.local.set({
        allowlist: updatedList
    });

    await applyRules();

    return updatedList;
}

export async function addCustomRule(domain) {
    const normalizedDomain = normalizeDomain(domain);

    const customDomains = await getCustomRules();

    if (customDomains.includes(normalizedDomain)) {
        throw new Error("This domain is already blocked.");
    }

    const updatedDomains = [
        ...customDomains,
        normalizedDomain
    ];

    await chrome.storage.local.set({
        [CUSTOM_RULES_STORAGE_KEY]: updatedDomains
    });

    try {
        await applyRules();
    } catch (error) {
        await chrome.storage.local.set({
            [CUSTOM_RULES_STORAGE_KEY]: customDomains
        });

        throw error;
    }

    return updatedDomains;
}

export async function removeCustomRule(domain) {
    const normalizedDomain = normalizeDomain(domain);

    const customDomains = await getCustomRules();

    const updatedDomains = customDomains.filter(
        site => site !== normalizedDomain
    );

    if (updatedDomains.length === customDomains.length) {
        throw new Error("Custom rule not found.");
    }

    await chrome.storage.local.set({
        [CUSTOM_RULES_STORAGE_KEY]: updatedDomains
    });

    try {
        await applyRules();
    } catch (error) {
        await chrome.storage.local.set({
            [CUSTOM_RULES_STORAGE_KEY]: customDomains
        });

        throw error;
    }

    return updatedDomains;
}
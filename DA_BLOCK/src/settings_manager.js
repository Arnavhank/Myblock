const DEFAULT_SETTINGS = {
    protectionEnabled: true,
    allowlist: []
};

// Initialize settings
export async function initializeSettings() {
    const result = await chrome.storage.local.get(
        Object.keys(DEFAULT_SETTINGS)
    );

    const missingSettings = {};

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
        if (result[key] === undefined) {
            missingSettings[key] = value;
        }
    }

    if (Object.keys(missingSettings).length > 0) {
        await chrome.storage.local.set(missingSettings);
    }
}

// Retrieve all settings
export async function getSettings() {
    const result = await chrome.storage.local.get(
        Object.keys(DEFAULT_SETTINGS)
    );

    return {
        ...DEFAULT_SETTINGS,
        ...result
    };
}

// Update protection status
export async function setProtectionEnabled(enabled) {
    await chrome.storage.local.set({
        protectionEnabled: enabled
    });
}

// Add website to allowlist
export async function addToAllowlist(domain) {
    const normalizedDomain = domain
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "");

    if (!normalizedDomain || !/^[a-z0-9.-]+$/.test(normalizedDomain)) {
        throw new Error("Invalid domain");
    }

    const settings = await getSettings();

    if (!settings.allowlist.includes(normalizedDomain)) {
        settings.allowlist.push(normalizedDomain);

        await chrome.storage.local.set({
            allowlist: settings.allowlist
        });
    }

    return settings.allowlist;
}

// Remove website from allowlist
export async function removeFromAllowlist(domain) {
    const settings = await getSettings();

    const updatedList = settings.allowlist.filter(
        site => site !== domain
    );

    await chrome.storage.local.set({
        allowlist: updatedList
    });

    return updatedList;
}
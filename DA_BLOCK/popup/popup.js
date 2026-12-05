// GET HTML ELEMENTS

const protectionToggle = document.getElementById("protectionToggle");
const protectionTitle = document.getElementById("protectionTitle");
const protectionSubtitle = document.getElementById("protectionSubtitle");
const statusIndicator = document.getElementById("statusIndicator");
const blockedCountElement = document.getElementById("blockedCount");

const customDomainInput = document.getElementById("customDomainInput");
const addRuleButton = document.getElementById("addRuleButton");
const customRulesList = document.getElementById("customRulesList");
const ruleMessage = document.getElementById("ruleMessage");


// UPDATE PROTECTION UI

function updateProtectionUI(isEnabled) {

    protectionTitle.textContent = isEnabled
        ? "Protection Active"
        : "Protection Disabled";

    protectionSubtitle.textContent = isEnabled
        ? "Your browser is protected"
        : "Protection is currently off";

    statusIndicator.style.backgroundColor = isEnabled
        ? "#A8DDB8"
        : "#EF4444";
}

// SHOW MESSAGE

function showRuleMessage(message, isError = false) {

    ruleMessage.textContent = message;

    ruleMessage.style.color = isError
        ? "#EF4444"
        : "#A8DDB8";

}


// LOAD SAVED SETTINGS

document.addEventListener("DOMContentLoaded", async () => {

    try {

        const result = await chrome.storage.local.get([
            "blockedCount",
            "protectionEnabled"
        ]);

        blockedCountElement.textContent = result.blockedCount || 0;

        const isEnabled = result.protectionEnabled !== false;

        protectionToggle.checked = isEnabled;

        updateProtectionUI(isEnabled);

        await loadCustomRules();

    }

    catch (error) {

        console.error("Failed to load settings:", error);

    }

});


// PROTECTION TOGGLE

protectionToggle.addEventListener("change", async () => {

    const isEnabled = protectionToggle.checked;

    try {

        const response = await chrome.runtime.sendMessage({

            type: "SET_PROTECTION",

            enabled: isEnabled

        });

        if (!response?.success) {
            throw new Error(response?.error || "Could not update protection");
        }

        updateProtectionUI(isEnabled);

    }

    catch (error) {

        console.error("Failed to update protection:", error);

        protectionToggle.checked = !isEnabled;

        updateProtectionUI(!isEnabled);

    }

});

// BLOCKED REQUEST COUNTER


chrome.storage.onChanged.addListener((changes) => {

    if (changes.blockedCount) {

        blockedCountElement.textContent =
            changes.blockedCount.newValue || 0;

    }

});

// LOAD CUSTOM RULES


async function loadCustomRules() {

    try {

        const response = await chrome.runtime.sendMessage({
            type: "GET_CUSTOM_RULES"
        });

        if (!response?.success) {
            throw new Error(response?.error || "Could not load custom rules");
        }

        displayCustomRules(response.rules || []);

    }

    catch (error) {

        console.error("Failed to load custom rules:", error);

        showRuleMessage("Unable to load custom rules.", true);

    }

}

// DISPLAY CUSTOM RULES

function displayCustomRules(rules) {

    customRulesList.innerHTML = "";

    if (rules.length === 0) {

        const emptyMessage = document.createElement("li");

        emptyMessage.className = "empty-rules";

        emptyMessage.textContent = "No custom rules added yet.";

        customRulesList.appendChild(emptyMessage);

        return;

    }

    rules.forEach((domain) => {

        const listItem = document.createElement("li");

        const domainText = document.createElement("span");

        domainText.textContent = domain;

        const removeButton = document.createElement("button");

        removeButton.textContent = "Remove";

        removeButton.className = "remove-rule-button";

        removeButton.type = "button";

        removeButton.addEventListener("click", () => {
            removeCustomRule(domain);
        });

        listItem.appendChild(domainText);

        listItem.appendChild(removeButton);

        customRulesList.appendChild(listItem);

    });

}



// ADD CUSTOM BLOCKING RULE

addRuleButton.addEventListener("click", async () => {

    const domain = customDomainInput.value.trim();

    if (!domain) {

        showRuleMessage("Please enter a domain.", true);

        return;

    }

    try {

        const response = await chrome.runtime.sendMessage({

            type: "ADD_CUSTOM_RULE",

            domain: domain

        });

        if (!response?.success) {
            throw new Error(response?.error || "Could not add rule");
        }

        customDomainInput.value = "";

        showRuleMessage("Blocking rule added successfully.");

        await loadCustomRules();

    }

    catch (error) {

        console.error("Failed to add custom rule:", error);

        showRuleMessage(error.message, true);

    }

});


// Remove custom blocking rules

async function removeCustomRule(domain) {

    try {

        const response = await chrome.runtime.sendMessage({

            type: "REMOVE_CUSTOM_RULE",

            domain: domain

        });

        if (!response?.success) {
            throw new Error(response?.error || "Could not remove rule");
        }

        showRuleMessage("Blocking rule removed successfully.");

        await loadCustomRules();

    }

    catch (error) {

        console.error("Failed to remove custom rule:", error);

        showRuleMessage(error.message, true);

    }

}
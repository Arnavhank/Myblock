// Initial filter rules for MyBlock

const FILTER_RULES = [
    {
        id: 1001,
        priority: 1,
        action: {
            type: "block"
        },
        condition: {
            urlFilter: "||doubleclick.net^",
            resourceTypes: [
                "script",
                "image",
                "xmlhttprequest",
                "sub_frame"
            ]
        }
    },

    {
        id: 1002,
        priority: 1,
        action: {
            type: "block"
        },
        condition: {
            urlFilter: "||googlesyndication.com^",
            resourceTypes: [
                "script",
                "image",
                "xmlhttprequest",
                "sub_frame"
            ]
        }
    },

    {
        id: 1003,
        priority: 1,
        action: {
            type: "block"
        },
        condition: {
            urlFilter: "||googleadservices.com^",
            resourceTypes: [
                "script",
                "image",
                "xmlhttprequest",
                "sub_frame"
            ]
        }
    }
];

// Return initial filter rules
export function getFilterRules() {
    return FILTER_RULES;
}
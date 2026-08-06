const axios = require("axios");

const JSONBIN_CONFIG = {
    masterKey: "$2a$10$uzKtl3x.raDfMfQnnwDS1.zRpLHtEPpAK8eQRhH0J2Uc8nGGe0KP.",
    accessKey: "$2a$10$mnxbfVjlpMVm5xcFu8bV2ejeYgq1u1O.E92GU3jmIqZGwFXXTdHNq",
    binId: "69f47dc8856a68218994001c",
    baseURL: "https://api.jsonbin.io/v3/b"
};

function getTodayDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatNumber(num) {
    if (num >= 1000000000) {
        return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'JT';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    return num.toString();
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    try {
        const response = await axios.get(
            `${JSONBIN_CONFIG.baseURL}/${JSONBIN_CONFIG.binId}/latest`,
            {
                headers: {
                    "X-Master-Key": JSONBIN_CONFIG.masterKey,
                    "X-Access-Key": JSONBIN_CONFIG.accessKey,
                    "Content-Type": "application/json"
                },
                timeout: 10000
            }
        );
        
        const record = response.data.record;
        const today = getTodayDate();
        let todayRequests = 0;
        
        if (record.date === today) {
            todayRequests = record.totalRequests || 0;
        }
        
        return res.status(200).json({
            success: true,
            totalRequests: todayRequests,
            formattedRequests: formatNumber(todayRequests)
        });
        
    } catch (error) {
        return res.status(200).json({
            success: true,
            totalRequests: 0,
            formattedRequests: '0'
        });
    }
}
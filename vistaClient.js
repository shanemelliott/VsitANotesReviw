var axios = require('axios');
const https = require('https');
const { getVistaConfig } = require('./config');

async function vistaClient(stationNo, duz, context, rpc, params) {
    try {
        const config = getVistaConfig();
        const url = config.url;
        const httpsAgent = new https.Agent({
            ca: [
                config.certificates.s2rca2,
                config.certificates.s2ica11,
            ],
            // Handle certificate validation issues
            rejectUnauthorized: false, // Allow self-signed certificates
            checkServerIdentity: function(host, cert) {
                // Custom certificate validation - return undefined to accept
                return undefined;
            },
            // Additional SSL options
            secureProtocol: 'TLSv1_2_method',
            ciphers: 'ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-SHA256:ECDHE-RSA-AES256-SHA384',
        });

        const api_client = axios.create({ url, httpsAgent });

        const { data: { data: { token } } } = await api_client.post(
            url + "auth/token",
            {
                "key": config.key
            }
        );

        // Format parameters correctly - each parameter should be an object with a "string" property
        const formattedParams = params ? params.map(param => {
            if (typeof param === 'string') {
                return { "string": param };
            } else if (typeof param === 'number') {
                return { "string": param.toString() };
            } else if (param === null || param === undefined) {
                return { "string": "" };
            } else {
                return { "string": String(param) };
            }
        }) : [];

        const rpcPayload = {
            "context": context,
            "rpc": rpc,
            "jsonResult": false,
            "parameters": formattedParams
        };

        const requestUrl = url + 'vista-sites/' + stationNo + '/users/' + duz + '/rpc/invoke';

        // Vista API request (detailed logging disabled for cleaner output)

        const { data: { payload } } = await api_client.post(
            requestUrl,
            rpcPayload,
            {
                headers: {
                    'authorization': 'Bearer ' + token
                }
            });

        return payload;
    } catch (error) {
        if (error.response) {
            console.error('HTTP error:', error.response.status, error.response.statusText);
            console.error('Response data:', error.response.data);
        } else {
            console.error('Error:', error.message);
        }
        throw error; // Re-throw the error for further handling if needed
    }
}

// Helper function to get TIU content
async function getTIUContent(tiuDocumentIEN) {
    try {
        const config = getVistaConfig();
        const result = await vistaClient(
            config.station, 
            config.duz, 
            'OR CPRS GUI CHART', 
            'TIU GET RECORD TEXT', 
            [tiuDocumentIEN]
        );
        
        return result;
    } catch (error) {
        console.error('Error fetching TIU content:', error);
        throw error;
    }
}

module.exports = { vistaClient, getTIUContent };
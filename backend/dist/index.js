import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { config as loadEnv } from 'dotenv';
import { OpenAI } from 'openai';
import { parse } from 'csv-parse/sync';
loadEnv();
const app = express();
const upload = multer({ storage: multer.memoryStorage() });
app.use(cors());
app.use(express.json());
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const targetSchema = {
    created_at: 'string',
    name: 'string',
    email: 'string',
    country_code: 'string',
    mobile_without_country_code: 'string',
    company: 'string',
    city: 'string',
    state: 'string',
    country: 'string',
    lead_owner: 'string',
    crm_status: 'GOOD_LEAD_FOLLOW_UP | DID_NOT_CONNECT | BAD_LEAD | SALE_DONE',
    crm_note: 'string',
    data_source: 'leads_on_demand | meridian_tower | eden_park | varah_swamy | sarjapur_plots | ""',
    possession_time: 'string',
    description: 'string',
};
const MAX_BATCH_RETRIES = 3;
const BATCH_SIZE = 8;
function escapeCsvText(value) {
    return value.replace(/\r?\n/g, '\\n').replace(/"/g, '\"');
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
async function retry(fn, attempts) {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            return await fn();
        }
        catch (error) {
            lastError = error;
            const delay = 200 * Math.pow(2, attempt - 1);
            console.warn(`Batch attempt ${attempt} failed, retrying after ${delay}ms`, error);
            if (attempt < attempts) {
                await sleep(delay);
            }
        }
    }
    throw lastError;
}
function buildPrompt(rows, headers) {
    return `You are a strict CRM data normalization engine.

Task: map each CSV row into the target JSON schema.

Target schema:
${JSON.stringify(targetSchema, null, 2)}

Rules:
- Use the first email found in the row. If no email exists, use empty string.
- Use the first phone/mobile found in the row. If no phone exists, use empty string.
- If both email and mobile are missing, SKIP the record and return it in the skipped array.
- Append secondary phone/email values into crm_note.
- Ensure crm_note and all string values are CSV-safe: replace raw newlines with \\n.
- Return a JSON object with two arrays: imported and skipped.
- Each item in imported must strictly match the schema.
- If a field is unknown, use an empty string.
- For crm_status choose the most appropriate value from the provided enum.
- For data_source, choose one of the allowed values or empty string.

Source headers:
${headers.join(', ')}

Source rows (JSON):
${JSON.stringify(rows.slice(0, 20), null, 2)}
`;
}
async function processChunk(rows, headers) {
    if (!openai) {
        return {
            imported: rows.map((row) => ({
                created_at: new Date().toISOString(),
                name: row.name || row['full name'] || row.contact || '',
                email: row.email || row['email address'] || '',
                country_code: row.country_code || '',
                mobile_without_country_code: row.mobile || row.phone || row['mobile number'] || '',
                company: row.company || '',
                city: row.city || '',
                state: row.state || '',
                country: row.country || '',
                lead_owner: row['lead owner'] || '',
                crm_status: 'GOOD_LEAD_FOLLOW_UP',
                crm_note: 'Imported via fallback mapping',
                data_source: '',
                possession_time: '',
                description: '',
            })),
            skipped: [],
        };
    }
    const response = await retry(async () => {
        return await openai.responses.create({
            model: 'gpt-4o-mini',
            input: [
                {
                    role: 'system',
                    content: `You are a precise data mapper. Return only valid JSON that matches this shape: {"imported": [...], "skipped": [...]}.`,
                },
                {
                    role: 'user',
                    content: buildPrompt(rows, headers),
                },
            ],
            temperature: 0,
        });
    }, MAX_BATCH_RETRIES);
    const raw = response.output_text;
    const parsed = JSON.parse(raw);
    return parsed;
}
function chunkArray(items, size) {
    const chunks = [];
    for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
    }
    return chunks;
}
app.post('/api/import-csv', upload.single('file'), async (req, res) => {
    try {
        if (!req.file?.buffer) {
            return res.status(400).json({ error: 'No file uploaded.' });
        }
        const csvText = req.file.buffer.toString('utf-8');
        const records = parse(csvText, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
        });
        const headers = Object.keys(records[0] || {});
        const chunks = chunkArray(records, BATCH_SIZE);
        const aggregated = { imported: [], skipped: [] };
        for (const chunk of chunks) {
            const outcome = await processChunk(chunk, headers);
            aggregated.imported.push(...(outcome.imported || []));
            aggregated.skipped.push(...(outcome.skipped || []));
        }
        const sanitizedImported = aggregated.imported.map((item) => {
            const normalized = item;
            return Object.fromEntries(Object.entries(normalized).map(([key, value]) => [key, typeof value === 'string' ? escapeCsvText(value) : value]));
        });
        const sanitizedSkipped = aggregated.skipped.map((item) => {
            const normalized = item;
            return Object.fromEntries(Object.entries(normalized).map(([key, value]) => [key, typeof value === 'string' ? escapeCsvText(value) : value]));
        });
        return res.json({
            imported: sanitizedImported,
            skipped: sanitizedSkipped,
            totalImported: sanitizedImported.length,
            totalSkipped: sanitizedSkipped.length,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'CSV import failed.' });
    }
});
app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});
const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
    console.log(`Backend listening on port ${port}`);
});

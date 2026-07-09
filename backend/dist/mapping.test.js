import { describe, it, expect } from 'vitest';
import { mapRowsFallback } from './mapping.js';
describe('mapRowsFallback', () => {
    it('maps rows with email or phone into imported', () => {
        const rows = [
            { name: 'Alice', email: 'alice@example.com', phone: '' },
            { name: 'Bob', phone: '1234567890' },
        ];
        const out = mapRowsFallback(rows);
        expect(out.imported).toHaveLength(2);
        expect(out.skipped).toHaveLength(0);
        expect(out.imported[0].email).toBe('alice@example.com');
        expect(out.imported[1].mobile_without_country_code).toBe('1234567890');
    });
    it('skips rows missing both email and phone', () => {
        const rows = [
            { name: 'NoContact', foo: 'bar' },
        ];
        const out = mapRowsFallback(rows);
        expect(out.imported).toHaveLength(0);
        expect(out.skipped).toHaveLength(1);
    });
});

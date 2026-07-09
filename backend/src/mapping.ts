export type InputRow = Record<string, string>;

export type Mapped = {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
};

function firstOf(...vals: Array<string | undefined>) {
  for (const v of vals) {
    if (v && v.toString().trim() !== '') return v.toString().trim();
  }
  return '';
}

export function mapRowsFallback(rows: InputRow[]) {
  const imported: Mapped[] = [];
  const skipped: InputRow[] = [];

  for (const row of rows) {
    const email = firstOf(row.email, row['email address'], row['e-mail'], row.E_mail);
    const phone = firstOf(row.phone, row.mobile, row['mobile number'], row.tel, row.phone_number);

    if (!email && !phone) {
      skipped.push(row);
      continue;
    }

    const crm_note_parts: string[] = [];
    // append any secondary emails/phones
    const extras = [] as string[];
    for (const key of Object.keys(row)) {
      const val = (row[key] || '').toString().trim();
      if (!val) continue;
      const k = key.toLowerCase();
      if ((k.includes('email') || k.includes('e-mail')) && val !== email) extras.push(val);
      if ((k.includes('phone') || k.includes('mobile') || k.includes('tel')) && val !== phone) extras.push(val);
    }
    if (extras.length) crm_note_parts.push('Extra contacts: ' + extras.join(', '));

    const mapped: Mapped = {
      created_at: new Date().toISOString(),
      name: firstOf(row.name, row['full name'], row.contact),
      email,
      country_code: firstOf(row.country_code, row['country code'], row.cc),
      mobile_without_country_code: phone,
      company: firstOf(row.company, row.org, row.organization),
      city: firstOf(row.city),
      state: firstOf(row.state),
      country: firstOf(row.country),
      lead_owner: firstOf(row['lead owner'], row.owner),
      crm_status: 'GOOD_LEAD_FOLLOW_UP',
      crm_note: crm_note_parts.join(' | '),
      data_source: '',
      possession_time: firstOf(row.possession_time),
      description: firstOf(row.description, row.notes),
    };

    imported.push(mapped);
  }

  return { imported, skipped };
}

export default mapRowsFallback;

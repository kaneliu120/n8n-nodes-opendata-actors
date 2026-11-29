import type { IDataObject } from 'n8n-workflow';

function text(value: unknown): string | undefined {
	if (value === null || value === undefined) return undefined;
	if (typeof value === 'string') {
		const trimmed = value.trim();
		return trimmed ? trimmed : undefined;
	}
	if (typeof value === 'number') return String(value);
	return undefined;
}

function obj(value: unknown): IDataObject | undefined {
	return value && typeof value === 'object' && !Array.isArray(value) ? (value as IDataObject) : undefined;
}

function firstEntry(list: unknown, ...keys: string[]): string | undefined {
	if (!Array.isArray(list)) return undefined;
	for (const entry of list) {
		const direct = text(entry);
		if (direct) return direct;
		const record = obj(entry);
		if (!record) continue;
		for (const key of keys) {
			const value = text(record[key]);
			if (value) return value;
		}
	}
	return undefined;
}

function pick(...values: Array<string | undefined>): string | undefined {
	return values.find((value) => value !== undefined);
}

function num(...values: unknown[]): number | undefined {
	for (const value of values) {
		const parsed = typeof value === 'string' ? Number(value) : value;
		if (typeof parsed === 'number' && Number.isFinite(parsed)) return parsed;
	}
	return undefined;
}

/**
 * Lifts the fleet's nested lead blocks (phones[], emails[], address{}, web{},
 * org{}, person{}, geo{}) into flat `lead*` columns. Clay, Make and Sheets map
 * top-level scalars directly; nested arrays need formulas there.
 */
export function flattenLead(row: IDataObject): IDataObject {
	const address = obj(row.address);
	const web = obj(row.web);
	const org = obj(row.org);
	const person = obj(row.person);
	const geo = obj(row.geo);
	const contractor = obj(row.contractor);
	const company = obj(row.company);

	const flat: IDataObject = {
		leadCompany: pick(
			text(row.companyName),
			text(row.supplierName),
			text(org?.name),
			text(row.holderName),
			text(row.legalName),
			text(row.firmName),
			text(contractor?.name),
			text(company?.name),
			text(row.officeName),
			text(row.name),
		),
		leadPhone: pick(
			firstEntry(row.phones, 'e164', 'value', 'raw'),
			text(row.phone),
			text(row.primaryPhone),
			text(row.companyContactNo),
			text(contractor?.phone),
			firstEntry(row.officePhones, 'number', 'value', 'e164'),
		),
		leadEmail: pick(firstEntry(row.emails, 'value'), text(row.email), text(contractor?.email)),
		leadWebsite: pick(
			text(web?.website),
			Array.isArray(row.web) ? firstEntry(row.web, 'url', 'value') : undefined,
			text(row.website),
			text(row.homePageUrl),
			text(company?.website),
			text(row.officeWebsite),
		),
		leadStreet: pick(text(address?.street), text(row.streetAddress), text(row.street), text(row.address1)),
		leadCity: pick(text(address?.locality), text(row.city), text(row.officeCity)),
		leadRegion: pick(text(address?.region), text(row.state), text(row.region), text(row.officeState)),
		leadPostalCode: pick(
			text(address?.postalCode),
			text(row.postalCode),
			text(row.zipCode),
			text(row.zip),
			text(row.officeZip),
		),
		leadCountry: pick(text(address?.country), text(row.countryCode), text(row.country), text(row.addressCountry)),
		leadAddress: pick(
			text(address?.full),
			text(row.address),
			text(row.addressText),
			text(row.longAddress),
			text(row.location),
		),
		leadContactName: pick(text(person?.name), text(row.contactName)),
		leadContactRole: pick(text(person?.role)),
		leadSocials: Array.isArray(web?.socials) ? (web?.socials as string[]).slice(0, 10).join(' | ') || undefined : undefined,
		leadLatitude: num(geo?.lat, row.latitude),
		leadLongitude: num(geo?.lng, row.longitude),
	};

	const result: IDataObject = {};
	for (const [key, value] of Object.entries(flat)) {
		if (value !== undefined) result[key] = value;
	}
	return result;
}

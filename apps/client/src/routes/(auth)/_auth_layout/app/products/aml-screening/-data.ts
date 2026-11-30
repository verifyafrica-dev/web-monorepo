import type {
	VerificationRequestCreatePayload,
	VerificationType,
} from "@verifyafrica/api-client/http/v2/verifications/verifications.types";

const AML_SCREENING_TYPE = "aml_screening" satisfies VerificationType;

export const AML_SCREENING_FILTERS = [
	{ key: "sanction", label: "SANCTION" },
	{ key: "warning", label: "WARNING" },
	{ key: "fitness_probity", label: "FITNESS PROBITY" },
	{ key: "pep", label: "PEP" },
	{ key: "pep_class_1", label: "PEP CLASS 1" },
	{ key: "pep_class_2", label: "PEP CLASS 2" },
	{ key: "pep_class_3", label: "PEP CLASS 3" },
	{ key: "pep_class_4", label: "PEP CLASS 4" },
	{ key: "adverse_media", label: "ADVERSE MEDIA" },
] as const;

export type AmlScreeningFilterKey =
	(typeof AML_SCREENING_FILTERS)[number]["key"];

export const DEFAULT_AML_SCREENING_FILTERS = Object.fromEntries(
	AML_SCREENING_FILTERS.map((filter) => [filter.key, true]),
) as Record<AmlScreeningFilterKey, boolean>;

export const DEFAULT_MATCH_SCORE = 70;

export function getSelectedAmlFilters(
	filters: Record<AmlScreeningFilterKey, boolean>,
) {
	return AML_SCREENING_FILTERS.filter((filter) => filters[filter.key]).map(
		(filter) => filter.key.replace(/_/g, "-"),
	);
}

export type AmlScreeningOptions = {
	filters: Record<AmlScreeningFilterKey, boolean>;
	matchScore: number;
	rcaSearch: boolean;
	aliasSearch: boolean;
	context: string;
	biometricSearchImage: string | null;
	ongoing: boolean;
	ongoingAdverseMedia: boolean;
};

/** Adds the monitoring flags only when chosen; the API rejects them outside Live. */
export function applyOngoingMonitoring(
	section: Record<string, unknown>,
	options: Pick<AmlScreeningOptions, "ongoing" | "ongoingAdverseMedia">,
) {
	if (options.ongoing) {
		section.ongoing = true;
	}
	if (options.ongoingAdverseMedia) {
		section.ongoing_adverse_media = true;
	}
	return section;
}

type AmlLinkFormValues = {
	email: string;
	screeningCountries: string[];
	dateOfBirth: string;
	urlLimit: string;
};

type AmlDirectFormValues = {
	email: string;
	screeningCountries: string[];
	fullName: string;
	dateOfBirth: string;
};

export function normalizeScreeningCountryCodes(codes: string[]) {
	const seen = new Set<string>();
	const normalized: string[] = [];
	for (const code of codes) {
		const next = code.trim().toUpperCase();
		if (!next || seen.has(next)) {
			continue;
		}
		seen.add(next);
		normalized.push(next);
	}
	return normalized;
}

function buildBackgroundChecks(
	mode: "link" | "direct",
	values: {
		screeningCountries: string[];
		fullName?: string;
		dateOfBirth?: string;
	},
	options: AmlScreeningOptions,
) {
	const backgroundChecks: Record<string, unknown> = {};
	const countries = normalizeScreeningCountryCodes(values.screeningCountries);

	if (mode === "direct") {
		backgroundChecks.name = {
			full_name: values.fullName?.trim() ?? "",
		};
	}

	if (values.dateOfBirth?.trim()) {
		backgroundChecks.dob = values.dateOfBirth.trim();
	}

	if (countries.length > 0) {
		backgroundChecks.countries = countries;
	}

	if (options.biometricSearchImage?.trim()) {
		backgroundChecks.biometric_search_image =
			options.biometricSearchImage.trim();
	}

	if (options.context.trim()) {
		backgroundChecks.context = options.context.trim();
	}

	return applyOngoingMonitoring(backgroundChecks, options);
}

function buildFiltersObject(options: AmlScreeningOptions) {
	return {
		filters: getSelectedAmlFilters(options.filters),
		match_score: options.matchScore,
		rca_search: options.rcaSearch,
		alias_search: options.aliasSearch,
	};
}

export function buildAmlScreeningLinkPayload(
	values: AmlLinkFormValues,
	options: AmlScreeningOptions,
): VerificationRequestCreatePayload {
	return {
		verification_type: AML_SCREENING_TYPE,
		method_type: "verify_link",
		input_data: {
			language: "EN",
			email: values.email.trim(),
			ttl: Number(values.urlLimit),
			filters: buildFiltersObject(options),
			background_checks: buildBackgroundChecks("link", values, options),
		},
	};
}

export function buildAmlScreeningDirectPayload(
	values: AmlDirectFormValues,
	options: AmlScreeningOptions,
): VerificationRequestCreatePayload {
	return {
		verification_type: AML_SCREENING_TYPE,
		method_type: "offsite",
		input_data: {
			language: "EN",
			email: values.email.trim(),
			filters: buildFiltersObject(options),
			background_checks: buildBackgroundChecks("direct", values, options),
		},
	};
}

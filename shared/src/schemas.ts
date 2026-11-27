/**
 * zod schemas for every SafePlate API request and response (ADR-003).
 * The backend validates with these; the frontend and its mocks are typed by them.
 * Field names are camelCase in JSON; the SQL columns they come from are noted where useful.
 */
import { z } from "zod";

// ---------- Shared primitives ----------

/** RESULT_TYPE.category */
export const ResultCategory = z.enum(["pass", "conditional", "fail", "closed", "other"]);
/** VIOLATION_TYPE.severity: `*` = 1 (minor), `**` = 2, `***` = 3 (critical) */
export const Severity = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export const Role = z.enum(["diner", "owner", "admin"]);

/** Boston-ish bounds; also enforced by CHECK constraints in the schema. */
export const Latitude = z.number().min(42.0).max(42.6);
export const Longitude = z.number().min(-71.4).max(-70.8);
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
export const IsoDateTime = z.string().datetime({ offset: true });
export const LicenseNo = z.string().trim().min(1).max(32).regex(/^[A-Za-z0-9-]+$/);
export const RiskScore = z.number().int().min(0).max(100);

export const Result = z.object({
  code: z.string().max(32), // RESULT_TYPE.result_code
  label: z.string().max(80),
  category: ResultCategory,
});

/** Latest inspection result shown on every card; always carries its date (4.10). */
export const LatestResult = Result.extend({ date: IsoDate });

export const Neighborhood = z.object({ id: z.number().int().positive(), name: z.string().max(80) });
export const ViolationCategory = z.object({
  slug: z.string().max(40), // pests, temperature, hygiene, equipment, ...
  label: z.string().max(60),
});

// ---------- Establishments ----------

export const EstablishmentSummary = z.object({
  licenseNo: LicenseNo,
  businessName: z.string().max(200),
  dbaName: z.string().max(200).nullable(),
  address: z.string().max(200),
  zip: z.string().max(10),
  neighborhood: z.string().max(80).nullable(),
  latitude: Latitude.nullable(),
  longitude: Longitude.nullable(),
  chainId: z.number().int().positive().nullable(),
  latestResult: LatestResult.nullable(),
  /** SafePlate's own estimate (v_risk_score); null = not enough recent data. */
  riskScore: RiskScore.nullable(),
});

/** sp_nearby rows add an exact distance in meters. */
export const NearbyEstablishment = EstablishmentSummary.extend({
  distanceM: z.number().nonnegative(),
});

export const EstablishmentDetail = EstablishmentSummary.extend({
  licenseCategory: z.string().max(80).nullable(),
  licenseStatus: z.string().max(40).nullable(),
  chain: z.object({ id: z.number().int().positive(), name: z.string().max(200) }).nullable(),
  followerCount: z.number().int().nonnegative(),
  reviewSummary: z.object({ count: z.number().int().nonnegative(), average: z.number().min(1).max(5).nullable() }),
});

export const Violation = z.object({
  id: z.number().int().positive(), // INSPECTION_VIOLATION.inspection_violation_id
  code: z.string().max(16),
  description: z.string().max(500),
  severity: Severity,
  category: z.string().max(40),
  status: z.string().max(20).nullable(), // e.g. Pass / Fail as recorded
  comments: z.string().max(4000).nullable(),
});

export const Inspection = z.object({
  inspectionId: z.number().int().positive(),
  date: IsoDate,
  result: Result,
  violations: z.array(Violation),
});

export const Review = z.object({
  reviewId: z.number().int().positive(),
  userName: z.string().max(80),
  rating: z.number().int().min(1).max(5),
  body: z.string().max(2000),
  createdAt: IsoDateTime,
});

export const Chain = z.object({
  chainId: z.number().int().positive(),
  chainName: z.string().max(200),
  locationCount: z.number().int().nonnegative(),
});

export const ChainComparison = z.object({
  chain: Chain,
  locations: z.array(EstablishmentSummary),
});

// ---------- Insights ----------

export const RecoveryInsight = z.object({
  licenseNo: LicenseNo,
  businessName: z.string().max(200),
  failDate: IsoDate,
  nextPassDate: IsoDate.nullable(),
  daysToRecover: z.number().int().nonnegative().nullable(),
  isRepeatFailure: z.boolean(),
});

export const ReviewsVsInspections = z.object({
  licenseNo: LicenseNo,
  businessName: z.string().max(200),
  reviewCount: z.number().int().nonnegative(),
  averageRating: z.number().min(1).max(5),
  riskScore: RiskScore.nullable(),
  latestResult: LatestResult.nullable(),
});

export const NeighborhoodInsight = z.object({
  neighborhood: Neighborhood,
  establishments: z.number().int().nonnegative(),
  failRate: z.number().min(0).max(1),
  averageRiskScore: z.number().min(0).max(100).nullable(),
});

// ---------- Users, follows, alerts ----------

export const User = z.object({
  userId: z.number().int().positive(),
  name: z.string().max(80),
  email: z.string().email().max(254),
  role: Role,
});

export const Follow = z.object({
  licenseNo: LicenseNo,
  businessName: z.string().max(200),
  neighborhood: z.string().max(80).nullable(),
  followedAt: IsoDateTime,
  latestResult: LatestResult.nullable(),
  riskScore: RiskScore.nullable(),
});

export const Alert = z.object({
  alertId: z.number().int().positive(),
  inspectionId: z.number().int().positive(),
  licenseNo: LicenseNo,
  businessName: z.string().max(200),
  inspectionDate: IsoDate,
  result: Result,
  createdAt: IsoDateTime,
  isRead: z.boolean(),
});

export const DataFreshness = z.object({ lastLoadedAt: IsoDateTime });

// ---------- Requests ----------

/** UTF-8 byte length without TextEncoder, so shared/ stays runtime-neutral (lone surrogates count as U+FFFD, 3 bytes). */
const utf8Bytes = (s: string) => {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  return n;
};

/** bcrypt reads only 72 bytes, so longer passwords are rejected, never truncated (4.8). */
export const Password = z
  .string()
  .min(12, "Use at least 12 characters.")
  .refine((s) => utf8Bytes(s) <= 72, "Use at most 72 bytes (about 72 plain characters).");

export const RegisterBody = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  password: Password,
});

export const LoginBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(256),
});

const Limit = (max: number, dflt: number) => z.coerce.number().int().min(1).max(max).default(dflt);
const Offset = z.coerce.number().int().min(0).max(10_000).default(0);

/** Location is used for this request only; never stored or logged (4.8). */
export const NearbyQuery = z.object({
  lat: z.coerce.number().pipe(Latitude),
  lng: z.coerce.number().pipe(Longitude),
  radius: z.coerce.number().int().min(50).max(5000).default(800),
  limit: Limit(50, 25),
});

export const SearchSort = z.enum(["relevance", "name", "risk", "recent"]);
export const SearchQuery = z.object({
  q: z.string().trim().max(100).optional(),
  neighborhood: z.coerce.number().int().positive().optional(),
  violation: z.string().max(40).regex(/^[a-z-]+$/).optional(),
  result: ResultCategory.optional(),
  sort: SearchSort.default("relevance"),
  limit: Limit(50, 20),
  offset: Offset,
});

export const LicenseNoParams = z.object({ licenseNo: LicenseNo });
export const IdParams = z.object({ id: z.coerce.number().int().positive() });
export const MinReviewsQuery = z.object({ minReviews: z.coerce.number().int().min(1).max(100).default(3) });

export const ReviewBody = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1).max(2000),
});

export const FollowBody = z.object({ licenseNo: LicenseNo });

export const AdminInspectionBody = z.object({
  licenseNo: LicenseNo,
  date: IsoDate,
  resultCode: z.string().max(32),
  violations: z
    .array(z.object({ code: z.string().max(16), status: z.string().max(20).optional(), comments: z.string().max(4000).optional() }))
    .max(50)
    .default([]),
});

// ---------- Envelopes ----------

export const ErrorResponse = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export const paginated = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    offset: z.number().int().nonnegative(),
  });

export const CsrfResponse = z.object({ token: z.string() });
export const HealthResponse = z.object({ status: z.literal("ok"), db: z.enum(["up", "down"]) });

// ---------- Inferred types (same name as each schema; value and type namespaces are separate) ----------

export type ResultCategory = z.infer<typeof ResultCategory>;
export type Severity = z.infer<typeof Severity>;
export type Role = z.infer<typeof Role>;
export type Result = z.infer<typeof Result>;
export type LatestResult = z.infer<typeof LatestResult>;
export type Neighborhood = z.infer<typeof Neighborhood>;
export type ViolationCategory = z.infer<typeof ViolationCategory>;
export type EstablishmentSummary = z.infer<typeof EstablishmentSummary>;
export type NearbyEstablishment = z.infer<typeof NearbyEstablishment>;
export type EstablishmentDetail = z.infer<typeof EstablishmentDetail>;
export type Violation = z.infer<typeof Violation>;
export type Inspection = z.infer<typeof Inspection>;
export type Review = z.infer<typeof Review>;
export type Chain = z.infer<typeof Chain>;
export type ChainComparison = z.infer<typeof ChainComparison>;
export type RecoveryInsight = z.infer<typeof RecoveryInsight>;
export type ReviewsVsInspections = z.infer<typeof ReviewsVsInspections>;
export type NeighborhoodInsight = z.infer<typeof NeighborhoodInsight>;
export type User = z.infer<typeof User>;
export type Follow = z.infer<typeof Follow>;
export type Alert = z.infer<typeof Alert>;
export type DataFreshness = z.infer<typeof DataFreshness>;
export type RegisterBody = z.infer<typeof RegisterBody>;
export type LoginBody = z.infer<typeof LoginBody>;
export type NearbyQuery = z.infer<typeof NearbyQuery>;
export type SearchQuery = z.infer<typeof SearchQuery>;
export type ReviewBody = z.infer<typeof ReviewBody>;
export type AdminInspectionBody = z.infer<typeof AdminInspectionBody>;
export type ErrorResponse = z.infer<typeof ErrorResponse>;

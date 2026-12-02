/** The data layer's public surface for app/, ui/ and screens/. */
export { DataProvider, createQueryClient } from "./DataProvider";
export * from "./hooks";
export { DEMO_ORIGIN, passwordProblem, SessionProvider, useGeolocation, useSession, validateLogin, validateRegister, type AuthResult, type FieldErrors, type GeoStatus, type Geolocation, type Origin, type SessionValue } from "./session";
export { ApiError, isApiError, isUnauthorized, type ApiErrorCode, type ArgsOf, type BodyOf, type ParamsOf, type QueryOf, type SafePlateApi } from "./api";
export { getApi, getMockControl, setApi } from "./client";
export * from "./places";
export { heroMediaId, mediaIdFromPhotoUrl, photoIdOf } from "./photos";
export { DATA_AS_OF, DEMO_ADMIN, DEMO_USER, MOCK_NOW_ISO, RESULT_TYPES, VIOLATION_TYPES, type ViolationType } from "./mock";
